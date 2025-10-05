"""
File upload routes.
Handles document uploads and extraction of treatments with AI enrichment.
"""
from flask import Blueprint, request, jsonify
from werkzeug.utils import secure_filename
import os
from services.document_parser import DocumentParser
from services.research_service import ResearchService
from concurrent.futures import ThreadPoolExecutor, as_completed

upload_bp = Blueprint('upload', __name__)

# Allowed file extensions
ALLOWED_EXTENSIONS = {'xlsx', 'xls', 'csv', 'pdf', 'docx', 'doc', 'txt'}

# Initialize services
research_service = ResearchService()


def allowed_file(filename):
    """Check if file extension is allowed"""
    return '.' in filename and filename.rsplit('.', 1)[1].lower() in ALLOWED_EXTENSIONS


def enrich_treatment(treatment, patient_context):
    """
    Enrich a single treatment with AI research.
    Detects conflicts between user data and AI recommendations.
    """
    try:
        # Get AI research
        ai_data = research_service.research_treatment(
            treatment_name=treatment['name'],
            patient_context=patient_context
        )
        
        # Detect conflicts
        conflicts = []
        
        # Check dosage conflict
        if treatment.get('dosage') and ai_data.get('dosage'):
            if treatment['dosage'].lower() != ai_data['dosage'].lower():
                conflicts.append({
                    'field': 'dosage',
                    'user_value': treatment['dosage'],
                    'ai_value': ai_data['dosage'],
                    'severity': 'medium'
                })
        
        # Check category conflict
        if treatment.get('category') and ai_data.get('category'):
            if treatment['category'] != ai_data['category']:
                conflicts.append({
                    'field': 'category',
                    'user_value': treatment['category'],
                    'ai_value': ai_data['category'],
                    'severity': 'low'
                })
        
        # Merge data (AI enrichment)
        enriched = {
            **treatment,  # Keep original data
            'generic_name': ai_data.get('generic_name'),
            'rx_norm_code': ai_data.get('rx_norm_code'),
            'dosage': ai_data.get('dosage') if not treatment.get('dosage') else treatment.get('dosage'),
            'frequency': ai_data.get('frequency') if not treatment.get('frequency') else treatment.get('frequency'),
            'route': ai_data.get('route', 'oral'),
            'schedule': {
                'times': ai_data.get('optimal_times', []),
                'days': [0,1,2,3,4,5,6]
            },
            'with_food': ai_data.get('with_food'),
            'description': ai_data.get('description', ''),
            'goals': ai_data.get('common_goals', []),
            'ai_risk_score': ai_data.get('risk_assessment', {}).get('score'),
            'ai_benefit_score': ai_data.get('benefit_assessment', {}).get('score'),
            'conflicts': conflicts,
            'ai_enriched': True
        }
        
        return enriched
        
    except Exception as e:
        print(f"Error enriching treatment {treatment['name']}: {e}")
        # Return original treatment if enrichment fails
        return {
            **treatment,
            'conflicts': [],
            'ai_enriched': False
        }


@upload_bp.route('', methods=['POST'])
def upload_file():
    """
    Handle file upload and parse treatments from the document.
    Optionally enriches with AI research concurrently.
    """
    # Check if file is in request
    if 'file' not in request.files:
        return jsonify({'error': 'No file provided', 'message': 'Please upload a file'}), 400
    
    file = request.files['file']
    
    # Check if file was selected
    if file.filename == '':
        return jsonify({'error': 'No file selected', 'message': 'Please select a file to upload'}), 400
    
    # Validate file extension
    if not allowed_file(file.filename):
        return jsonify({
            'error': 'Invalid file type',
            'message': f'Allowed file types: {", ".join(ALLOWED_EXTENSIONS)}'
        }), 400
    
    # Check if AI enrichment is requested
    enrich_with_ai = request.form.get('enrich', 'true').lower() == 'true'
    patient_context = {}
    
    if enrich_with_ai:
        # Get patient context from form data
        import json
        context_str = request.form.get('patient_context', '{}')
        try:
            patient_context = json.loads(context_str)
        except:
            patient_context = {}
    
    try:
        # Get file extension
        filename = secure_filename(file.filename)
        file_extension = filename.rsplit('.', 1)[1].lower()
        
        # Read file content
        file_content = file.read()
        
        # Parse document based on file type
        parser = DocumentParser()
        
        if file_extension in ['xlsx', 'xls']:
            treatments = parser.parse_excel(file_content)
        elif file_extension == 'csv':
            treatments = parser.parse_csv(file_content)
        elif file_extension == 'pdf':
            treatments = parser.parse_pdf(file_content)
        elif file_extension in ['docx', 'doc']:
            treatments = parser.parse_word(file_content)
        elif file_extension == 'txt':
            treatments = parser.parse_text(file_content)
        else:
            return jsonify({'error': 'Unsupported file type'}), 400
        
        # Enrich treatments with AI research (concurrent)
        if enrich_with_ai and research_service.perplexity_available:
            enriched_treatments = []
            
            # Use ThreadPoolExecutor for concurrent API calls
            with ThreadPoolExecutor(max_workers=5) as executor:
                # Submit all research tasks
                future_to_treatment = {
                    executor.submit(enrich_treatment, treatment, patient_context): treatment
                    for treatment in treatments
                }
                
                # Collect results as they complete
                for future in as_completed(future_to_treatment):
                    try:
                        enriched = future.result()
                        enriched_treatments.append(enriched)
                    except Exception as e:
                        original = future_to_treatment[future]
                        print(f"Failed to enrich {original['name']}: {e}")
                        enriched_treatments.append(original)
            
            treatments = enriched_treatments
        
        # Count conflicts
        total_conflicts = sum(len(t.get('conflicts', [])) for t in treatments)
        
        return jsonify({
            'message': 'File processed successfully',
            'filename': filename,
            'treatments': treatments,
            'count': len(treatments),
            'enriched': enrich_with_ai and research_service.perplexity_available,
            'total_conflicts': total_conflicts
        }), 200
        
    except Exception as e:
        print(f"Error processing file: {e}")
        return jsonify({
            'error': 'Failed to process file',
            'message': str(e)
        }), 500


@upload_bp.route('/supported-formats', methods=['GET'])
def get_supported_formats():
    """Get list of supported file formats"""
    return jsonify({
        'formats': list(ALLOWED_EXTENSIONS),
        'descriptions': {
            'xlsx': 'Microsoft Excel (2007+)',
            'xls': 'Microsoft Excel (97-2003)',
            'csv': 'Comma-Separated Values',
            'pdf': 'Portable Document Format',
            'docx': 'Microsoft Word (2007+)',
            'doc': 'Microsoft Word (97-2003)',
            'txt': 'Plain Text'
        }
    }), 200