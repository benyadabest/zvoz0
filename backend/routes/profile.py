"""
User profile routes for patient context management.
"""
from flask import Blueprint, request, jsonify
from supabase import create_client, Client
import os

profile_bp = Blueprint('profile', __name__)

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


@profile_bp.route('', methods=['GET'])
def get_profile():
    """Get user profile"""
    auth_header = request.headers.get('Authorization')
    user_id = get_user_id_from_token(auth_header)
    
    if not user_id:
        return jsonify({'error': 'Unauthorized'}), 401
    
    try:
        response = supabase.table('user_profiles')\
            .select('*')\
            .eq('user_id', user_id)\
            .execute()
        
        if not response.data:
            return jsonify({'profile': None, 'exists': False}), 200
        
        return jsonify({'profile': response.data[0], 'exists': True}), 200
        
    except Exception as e:
        print(f"Error fetching profile: {e}")
        return jsonify({'error': 'Failed to fetch profile', 'message': str(e)}), 500


@profile_bp.route('', methods=['POST'])
def create_profile():
    """Create user profile (first-time setup)"""
    auth_header = request.headers.get('Authorization')
    user_id = get_user_id_from_token(auth_header)
    
    if not user_id:
        return jsonify({'error': 'Unauthorized'}), 401
    
    try:
        data = request.get_json()
        
        profile = {
            'user_id': user_id,
            'first_name': data.get('first_name'),
            'primary_condition': data.get('primary_condition'),
            'diagnosis': data.get('diagnosis'),
            'condition_stage': data.get('condition_stage'),
            'diagnosis_date': data.get('diagnosis_date') if data.get('diagnosis_date') else None,
            'age': data.get('age') if data.get('age') else None,
            'weight_lbs': data.get('weight_lbs') if data.get('weight_lbs') else None,
            'allergies': data.get('allergies', []),
            'comorbidities': data.get('comorbidities', []),
            'primary_goals': data.get('primary_goals', [])
        }
        
        response = supabase.table('user_profiles').insert(profile).execute()
        
        return jsonify({
            'message': 'Profile created',
            'profile': response.data[0]
        }), 201
        
    except Exception as e:
        print(f"Error creating profile: {e}")
        return jsonify({'error': 'Failed to create profile', 'message': str(e)}), 500


@profile_bp.route('', methods=['PUT'])
def update_profile():
    """Update user profile"""
    auth_header = request.headers.get('Authorization')
    user_id = get_user_id_from_token(auth_header)
    
    if not user_id:
        return jsonify({'error': 'Unauthorized'}), 401
    
    try:
        data = request.get_json()
        
        update_data = {}
        allowed_fields = [
            'first_name', 'primary_condition', 'diagnosis', 'condition_stage', 'diagnosis_date',
            'age', 'weight_lbs', 'allergies', 'comorbidities', 'primary_goals'
        ]
        
        for field in allowed_fields:
            if field in data:
                update_data[field] = data[field]
        
        response = supabase.table('user_profiles')\
            .update(update_data)\
            .eq('user_id', user_id)\
            .execute()
        
        if not response.data:
            return jsonify({'error': 'Profile not found'}), 404
        
        return jsonify({
            'message': 'Profile updated',
            'profile': response.data[0]
        }), 200
        
    except Exception as e:
        print(f"Error updating profile: {e}")
        return jsonify({'error': 'Failed to update profile', 'message': str(e)}), 500
