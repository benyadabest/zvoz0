"""
Treatment routes for CRUD operations with auto-save.
"""
from flask import Blueprint, request, jsonify
from supabase import create_client, Client
import os

treatments_bp = Blueprint('treatments', __name__)

# Initialize Supabase with service role key
supabase: Client = create_client(
    os.getenv('SUPABASE_URL'),
    os.getenv('SUPABASE_SERVICE_KEY')
)


def get_user_id_from_token(auth_header):
    """Extract user ID from authorization token."""
    if not auth_header or not auth_header.startswith('Bearer '):
        return None
    
    token = auth_header.replace('Bearer ', '')
    
    try:
        user = supabase.auth.get_user(token)
        return user.user.id if user and user.user else None
    except Exception as e:
        print(f"Error verifying token: {e}")
        return None


@treatments_bp.route('', methods=['GET'])
def get_treatments():
    """Get all treatments for the user"""
    auth_header = request.headers.get('Authorization')
    user_id = get_user_id_from_token(auth_header)
    
    if not user_id:
        return jsonify({'error': 'Unauthorized'}), 401
    
    try:
        response = supabase.table('treatments')\
            .select('*')\
            .eq('user_id', user_id)\
            .order('created_at', desc=False)\
            .execute()
        
        return jsonify({
            'treatments': response.data,
            'count': len(response.data)
        }), 200
        
    except Exception as e:
        print(f"Error fetching treatments: {e}")
        return jsonify({'error': 'Failed to fetch treatments', 'message': str(e)}), 500


@treatments_bp.route('/<treatment_id>', methods=['GET'])
def get_treatment(treatment_id):
    """Get a specific treatment"""
    auth_header = request.headers.get('Authorization')
    user_id = get_user_id_from_token(auth_header)
    
    if not user_id:
        return jsonify({'error': 'Unauthorized'}), 401
    
    try:
        response = supabase.table('treatments')\
            .select('*')\
            .eq('id', treatment_id)\
            .eq('user_id', user_id)\
            .execute()
        
        if not response.data:
            return jsonify({'error': 'Treatment not found'}), 404
        
        return jsonify(response.data[0]), 200
        
    except Exception as e:
        print(f"Error fetching treatment: {e}")
        return jsonify({'error': 'Failed to fetch treatment', 'message': str(e)}), 500


@treatments_bp.route('', methods=['POST'])
def create_treatment():
    """Create a new treatment (auto-saves)"""
    auth_header = request.headers.get('Authorization')
    user_id = get_user_id_from_token(auth_header)
    
    if not user_id:
        return jsonify({'error': 'Unauthorized'}), 401
    
    try:
        data = request.get_json()
        
        # Build treatment object
        treatment = {
            'user_id': user_id,
            'name': data.get('name'),
            'generic_name': data.get('generic_name'),
            'rx_norm_code': data.get('rx_norm_code'),
            'category': data.get('category', 'Standard of Care'),
            'goals': data.get('goals', []),
            'dosage': data.get('dosage'),
            'frequency': data.get('frequency'),
            'route': data.get('route'),
            'schedule': data.get('schedule', {}),
            'with_food': data.get('with_food'),
            'description': data.get('description'),
            'ai_risk_score': data.get('ai_risk_score'),
            'ai_benefit_score': data.get('ai_benefit_score'),
            'ai_metadata': data.get('ai_metadata', {}),
            'status': data.get('status', 'active'),
            'start_date': data.get('start_date'),
            'patient_notes': data.get('patient_notes', '')
        }
        
        response = supabase.table('treatments').insert(treatment).execute()
        
        return jsonify({
            'message': 'Treatment created',
            'treatment': response.data[0]
        }), 201
        
    except Exception as e:
        print(f"Error creating treatment: {e}")
        return jsonify({'error': 'Failed to create treatment', 'message': str(e)}), 500


@treatments_bp.route('/<treatment_id>', methods=['PUT'])
def update_treatment(treatment_id):
    """Update treatment (auto-save)"""
    auth_header = request.headers.get('Authorization')
    user_id = get_user_id_from_token(auth_header)
    
    if not user_id:
        return jsonify({'error': 'Unauthorized'}), 401
    
    try:
        data = request.get_json()
        
        # Build update object (only include provided fields)
        update_data = {}
        allowed_fields = [
            'name', 'generic_name', 'rx_norm_code', 'category', 'goals',
            'dosage', 'frequency', 'route', 'schedule', 'with_food',
            'description', 'ai_risk_score', 'ai_benefit_score', 'ai_metadata',
            'status', 'start_date', 'end_date', 'patient_notes'
        ]
        
        for field in allowed_fields:
            if field in data:
                update_data[field] = data[field]
        
        response = supabase.table('treatments')\
            .update(update_data)\
            .eq('id', treatment_id)\
            .eq('user_id', user_id)\
            .execute()
        
        if not response.data:
            return jsonify({'error': 'Treatment not found'}), 404
        
        return jsonify({
            'message': 'Treatment updated',
            'treatment': response.data[0]
        }), 200
        
    except Exception as e:
        print(f"Error updating treatment: {e}")
        return jsonify({'error': 'Failed to update treatment', 'message': str(e)}), 500


@treatments_bp.route('/<treatment_id>', methods=['DELETE'])
def delete_treatment(treatment_id):
    """Delete a treatment"""
    auth_header = request.headers.get('Authorization')
    user_id = get_user_id_from_token(auth_header)
    
    if not user_id:
        return jsonify({'error': 'Unauthorized'}), 401
    
    try:
        response = supabase.table('treatments')\
            .delete()\
            .eq('id', treatment_id)\
            .eq('user_id', user_id)\
            .execute()
        
        if not response.data:
            return jsonify({'error': 'Treatment not found'}), 404
        
        return jsonify({'message': 'Treatment deleted'}), 200
        
    except Exception as e:
        print(f"Error deleting treatment: {e}")
        return jsonify({'error': 'Failed to delete treatment', 'message': str(e)}), 500
