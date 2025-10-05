"""
AI Service for Claude API Integration
Handles AI-powered question answering and text extraction using Anthropic's Claude.
"""
import os
import json
from anthropic import Anthropic


class AIService:
    """Service for interacting with Claude AI"""
    
    def __init__(self):
        self.api_key = os.getenv('ANTHROPIC_API_KEY')
        self.client = None
        
        if self.api_key:
            try:
                self.client = Anthropic(api_key=self.api_key)
            except Exception as e:
                print(f"Failed to initialize Anthropic client: {e}")
                self.client = None
    
    def is_configured(self):
        """Check if AI service is properly configured"""
        return self.client is not None and self.api_key is not None
    
    def answer_question(self, question, treatment_name='', treatment_notes='', context=''):
        """
        Answer a question about a treatment using Claude.
        
        Args:
            question: The user's question
            treatment_name: Name of the treatment (optional)
            treatment_notes: Existing notes about the treatment (optional)
            context: Additional context (optional)
        
        Returns:
            AI-generated answer as a string
        """
        if not self.is_configured():
            raise Exception("AI service is not configured. Please set ANTHROPIC_API_KEY.")
        
        # Build the prompt with context
        prompt = self._build_question_prompt(question, treatment_name, treatment_notes, context)
        
        try:
            # Call Claude API
            message = self.client.messages.create(
                model="claude-3-5-sonnet-20241022",
                max_tokens=1024,
                messages=[
                    {"role": "user", "content": prompt}
                ]
            )
            
            # Extract text response
            response_text = message.content[0].text
            return response_text
            
        except Exception as e:
            print(f"Error calling Claude API: {e}")
            raise Exception(f"Failed to get AI response: {str(e)}")
    
    def extract_treatments_from_text(self, text):
        """
        Extract structured treatment data from unstructured text using AI.
        
        Args:
            text: Unstructured text containing treatment information
        
        Returns:
            List of treatment dictionaries with name, category, and notes
        """
        if not self.is_configured():
            raise Exception("AI service is not configured. Please set ANTHROPIC_API_KEY.")
        
        # Build prompt for extraction
        prompt = self._build_extraction_prompt(text)
        
        try:
            # Call Claude API
            message = self.client.messages.create(
                model="claude-3-5-sonnet-20241022",
                max_tokens=2048,
                messages=[
                    {"role": "user", "content": prompt}
                ]
            )
            
            # Extract and parse JSON response
            response_text = message.content[0].text
            
            # Try to extract JSON from response
            treatments = self._parse_treatment_json(response_text)
            return treatments
            
        except Exception as e:
            print(f"Error extracting treatments with AI: {e}")
            raise Exception(f"Failed to extract treatments: {str(e)}")
    
    def _build_question_prompt(self, question, treatment_name, treatment_notes, context):
        """Build a prompt for answering questions about treatments"""
        prompt_parts = [
            "You are a knowledgeable medical assistant helping with treatment protocols.",
            "Please provide accurate, helpful information based on the question.",
            ""
        ]
        
        if treatment_name:
            prompt_parts.append(f"Treatment: {treatment_name}")
        
        if treatment_notes:
            prompt_parts.append(f"Existing Notes: {treatment_notes}")
        
        if context:
            prompt_parts.append(f"Additional Context: {context}")
        
        prompt_parts.extend([
            "",
            f"Question: {question}",
            "",
            "Please provide a clear, concise answer. Include relevant medical information, ",
            "but remind the user to consult with healthcare professionals for medical advice."
        ])
        
        return "\n".join(prompt_parts)
    
    def _build_extraction_prompt(self, text):
        """Build a prompt for extracting treatments from text"""
        prompt = f"""You are a medical data extraction assistant. Extract treatment information from the following text and format it as a JSON array.

Each treatment should have:
- name: The treatment/medication name
- category: One of "Standard of Care", "Lifestyle", "Off-Label Drugs", or "Supplements"
- notes: Any relevant details, dosage, or notes

Text to analyze:
{text}

Respond ONLY with a valid JSON array in this exact format:
[
  {{"name": "Treatment Name", "category": "Standard of Care", "notes": "Any relevant notes"}},
  {{"name": "Another Treatment", "category": "Supplements", "notes": "Details here"}}
]

If no treatments are found, return an empty array: []
"""
        return prompt
    
    def _parse_treatment_json(self, response_text):
        """
        Parse treatment JSON from AI response.
        Handles cases where AI adds explanation text around the JSON.
        """
        try:
            # Try to find JSON array in response
            start_idx = response_text.find('[')
            end_idx = response_text.rfind(']') + 1
            
            if start_idx != -1 and end_idx > start_idx:
                json_str = response_text[start_idx:end_idx]
                treatments = json.loads(json_str)
                
                # Validate structure
                if isinstance(treatments, list):
                    validated = []
                    for t in treatments:
                        if isinstance(t, dict) and 'name' in t:
                            validated.append({
                                'name': t.get('name', ''),
                                'category': t.get('category', 'Standard of Care'),
                                'notes': t.get('notes', '')
                            })
                    return validated
            
            # If parsing fails, return empty list
            return []
            
        except json.JSONDecodeError as e:
            print(f"JSON parsing error: {e}")
            print(f"Response text: {response_text}")
            return []
