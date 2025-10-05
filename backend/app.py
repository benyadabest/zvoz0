"""
Main Flask application entry point.
Sets up CORS, registers blueprints, and starts the server.
"""
from flask import Flask, jsonify
from flask_cors import CORS
from config import Config

# Import route blueprints
from routes.treatments import treatments_bp
from routes.profile import profile_bp
from routes.upload import upload_bp
from routes.ai import ai_bp

def create_app():
    """Create and configure the Flask application"""
    app = Flask(__name__)
    
    # Load configuration
    app.config.from_object(Config)
    
    # Validate configuration
    Config.validate_config()
    
    # Enable CORS
    CORS(app, resources={
        r"/api/*": {
            "origins": app.config['CORS_ORIGINS'],
            "methods": ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
            "allow_headers": ["Content-Type", "Authorization"],
            "expose_headers": ["Content-Type", "Authorization"],
            "supports_credentials": True,
            "max_age": 3600
        }
    })
    
    # Register blueprints
    app.register_blueprint(treatments_bp, url_prefix='/api/treatments')
    app.register_blueprint(profile_bp, url_prefix='/api/profile')
    app.register_blueprint(upload_bp, url_prefix='/api/upload')
    app.register_blueprint(ai_bp, url_prefix='/api/ai')
    
    # Health check endpoint
    @app.route('/api/health', methods=['GET'])
    def health_check():
        """Simple health check endpoint"""
        return jsonify({
            'status': 'healthy',
            'message': 'Treatment Protocol Builder API is running'
        }), 200
    
    # Root endpoint
    @app.route('/', methods=['GET'])
    def root():
        """Root endpoint with API information"""
        return jsonify({
            'name': 'Zvoz Health - Smart Protocol Wallet API',
            'version': '3.0.0',
            'endpoints': {
                'health': '/api/health',
                'treatments': '/api/treatments',
                'profile': '/api/profile',
                'upload': '/api/upload',
                'ai': '/api/ai',
                'research': '/api/ai/research'
            }
        }), 200
    
    # Error handlers
    @app.errorhandler(404)
    def not_found(error):
        """Handle 404 errors"""
        return jsonify({
            'error': 'Not found',
            'message': 'The requested resource was not found'
        }), 404
    
    @app.errorhandler(500)
    def internal_error(error):
        """Handle 500 errors"""
        return jsonify({
            'error': 'Internal server error',
            'message': 'An unexpected error occurred'
        }), 500
    
    return app

if __name__ == '__main__':
    app = create_app()
    print('🚀 Starting Treatment Protocol Builder API...')
    print(f'📡 Server running on http://127.0.0.1:5001')
    print(f'🔧 Debug mode: {app.config["DEBUG"]}')
    app.run(host='0.0.0.0', port=5001, debug=app.config['DEBUG'])
