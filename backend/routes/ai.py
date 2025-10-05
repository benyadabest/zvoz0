"""
AI routes for Claude API integration.
Handles AI-powered questions and treatment research.
"""
from flask import Blueprint, request, jsonify
from services.ai_service import AIService
from services.research_service import ResearchService

ai_bp = Blueprint('ai', __name__)

# Initialize services
ai_service = AIService()
research_service = ResearchService()


@ai_bp.route('/ask', methods=['POST'])
def ask_question():
    """
    Ask AI a question about a treatment.
    Expects JSON body with:
    - question: The user's question
    - treatment_name: (optional) Name of the treatment being asked about
    - treatment_notes: (optional) Any existing notes about the treatment
    - context: (optional) Additional context
    """
    try:
        data = request.get_json()
        
        # Validate required fields
        if not data or not data.get('question'):
            return jsonify({
                'error': 'Validation error',
                'message': 'Question is required'
            }), 400
        
        question = data.get('question')
        treatment_name = data.get('treatment_name', '')
        treatment_notes = data.get('treatment_notes', '')
        context = data.get('context', '')
        
        # Get AI response
        response = ai_service.answer_question(
            question=question,
            treatment_name=treatment_name,
            treatment_notes=treatment_notes,
            context=context
        )
        
        return jsonify({
            'question': question,
            'answer': response,
            'treatment_name': treatment_name
        }), 200
        
    except Exception as e:
        print(f"Error processing AI request: {e}")
        return jsonify({
            'error': 'Failed to process AI request',
            'message': str(e)
        }), 500


@ai_bp.route('/examples', methods=['GET'])
def get_example_questions():
    """Get example questions users can ask"""
    examples = [
        "What are the common side effects?",
        "What is the typical dosage?",
        "Are there any drug interactions I should know about?",
        "What is the mechanism of action?",
        "What are alternative treatments?",
        "How long does it take to see results?",
        "What are the contraindications?",
        "Is this treatment FDA approved?"
    ]
    
    return jsonify({
        'examples': examples
    }), 200


@ai_bp.route('/research', methods=['POST'])
def research_treatment():
    """
    Deep research on a treatment using Perplexity/Claude.
    Returns comprehensive structured data about the treatment.
    """
    try:
        data = request.get_json()
        
        if not data or not data.get('treatment_name'):
            return jsonify({'error': 'treatment_name is required'}), 400
        
        treatment_name = data.get('treatment_name')
        patient_context = data.get('patient_context', {})
        
        # Perform deep research
        research_results = research_service.research_treatment(
            treatment_name=treatment_name,
            patient_context=patient_context
        )
        
        return jsonify(research_results), 200
        
    except Exception as e:
        print(f"Error in treatment research: {e}")
        return jsonify({
            'error': 'Research failed',
            'message': str(e)
        }), 500


@ai_bp.route('/health', methods=['GET'])
def ai_health_check():
    """Check if AI services are properly configured"""
    anthropic_ok = ai_service.is_configured()
    perplexity_ok = research_service.perplexity_available
    
    return jsonify({
        'anthropic': 'configured' if anthropic_ok else 'missing',
        'perplexity': 'configured' if perplexity_ok else 'missing',
        'status': 'healthy' if (anthropic_ok or perplexity_ok) else 'error'
    }), 200
