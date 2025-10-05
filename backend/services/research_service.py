"""
Research Service for deep treatment analysis.
Uses Perplexity AI for comprehensive treatment research with citations.
Falls back to Claude if Perplexity not configured.
"""
import os
import json
import requests
from anthropic import Anthropic


class ResearchService:
    """Service for deep treatment research"""
    
    def __init__(self):
        self.perplexity_key = os.getenv('PERPLEXITY_API_KEY')
        self.anthropic_key = os.getenv('ANTHROPIC_API_KEY')
        
        self.perplexity_available = self.perplexity_key is not None
        self.anthropic_client = None
        
        if self.anthropic_key:
            try:
                self.anthropic_client = Anthropic(api_key=self.anthropic_key)
            except Exception as e:
                print(f"Failed to initialize Anthropic: {e}")
    
    def research_treatment(self, treatment_name, patient_context):
        """
        Perform deep research on a treatment.
        Returns comprehensive structured data.
        """
        if self.perplexity_available:
            return self._research_with_perplexity(treatment_name, patient_context)
        elif self.anthropic_client:
            return self._research_with_claude(treatment_name, patient_context)
        else:
            raise Exception("No AI service configured")
    
    def _research_with_perplexity(self, treatment_name, patient_context):
        """Use Perplexity for research with citations"""
        try:
            url = "https://api.perplexity.ai/chat/completions"
            
            prompt = self._build_research_prompt(treatment_name, patient_context)
            
            payload = {
                "model": "sonar-reasoning-pro",
                "messages": [
                    {"role": "user", "content": prompt}
                ]
            }
            
            headers = {
                "Authorization": f"Bearer {self.perplexity_key}",
                "Content-Type": "application/json"
            }
            
            response = requests.post(url, json=payload, headers=headers, timeout=30)
            response.raise_for_status()
            
            result = response.json()
            content = result['choices'][0]['message']['content']
            citations = result.get('citations', [])
            
            # Parse structured response
            return self._parse_research_response(content, citations)
            
        except Exception as e:
            print(f"Perplexity research failed: {e}")
            # Fallback to Claude
            if self.anthropic_client:
                return self._research_with_claude(treatment_name, patient_context)
            raise
    
    def _research_with_claude(self, treatment_name, patient_context):
        """Fallback: Use Claude for research"""
        try:
            # Re-initialize Anthropic client if needed
            if not self.anthropic_client and self.anthropic_key:
                self.anthropic_client = Anthropic(api_key=self.anthropic_key)
            
            if not self.anthropic_client:
                raise Exception("Anthropic client not available")
            
            prompt = self._build_research_prompt(treatment_name, patient_context)
            
            message = self.anthropic_client.messages.create(
                model="claude-3-5-sonnet-20241022",
                max_tokens=2000,
                temperature=0.2,
                messages=[{"role": "user", "content": prompt}]
            )
            
            content = message.content[0].text
            
            # Parse response (no citations from Claude)
            return self._parse_research_response(content, [])
            
        except Exception as e:
            print(f"Claude research failed: {e}")
            raise Exception(f"Research failed: {str(e)}")
    
    def _build_research_prompt(self, treatment_name, patient_context):
        """Build comprehensive research prompt"""
        diagnosis = patient_context.get('diagnosis', 'general condition')
        condition_stage = patient_context.get('condition_stage', '')
        comorbidities = patient_context.get('comorbidities', [])
        allergies = patient_context.get('allergies', [])
        
        prompt = f"""
Research the treatment "{treatment_name}" for a patient with {diagnosis} {condition_stage}.

Patient context:
- Other conditions: {', '.join(comorbidities) if comorbidities else 'None'}
- Allergies: {', '.join(allergies) if allergies else 'None'}

Provide a structured JSON response with:

{{
  "name": "Full treatment name",
  "generic_name": "Generic name if applicable",
  "rx_norm_code": "RxNorm code if applicable",
  "category": "One of: Standard of Care, Off-Label, Clinical Trial, Supplement, Lifestyle",
  "dosage": "Typical dosage (e.g., '20mg daily')",
  "frequency": "Frequency (e.g., 'daily', 'twice daily', 'weekly')",
  "route": "Route (e.g., 'oral', 'IV', 'topical')",
  "optimal_times": ["Morning", "Evening"],
  "with_food": true or false or null,
  "description": "Brief description (2-3 sentences) of what it is and what it's for",
  "common_goals": [
    {{"category": "Disease Control", "specific": "Shrink tumor"}},
    {{"category": "Symptom Management", "specific": "Reduce pain"}}
  ],
  "risk_assessment": {{
    "score": 1-100,
    "rationale": "Brief explanation of risks",
    "main_side_effects": ["side effect 1", "side effect 2"]
  }},
  "benefit_assessment": {{
    "score": 1-100,
    "rationale": "Brief explanation of expected benefits",
    "expected_outcomes": ["outcome 1", "outcome 2"]
  }},
  "interactions": ["Drug interaction warnings if any"],
  "contraindications": ["Contraindications if any"],
  "evidence_quality": "strong, moderate, or limited",
  "confidence": 1-100
}}

Respond ONLY with valid JSON. Be evidence-based and cite current guidelines.
"""
        return prompt
    
    def _parse_research_response(self, content, citations=None):
        """Parse and structure the research response"""
        try:
            # Extract JSON from response
            start_idx = content.find('{')
            end_idx = content.rfind('}') + 1
            
            if start_idx != -1 and end_idx > start_idx:
                json_str = content[start_idx:end_idx]
                data = json.loads(json_str)
                
                # Add citations if available
                if citations:
                    data['citations'] = citations
                
                return data
            
            raise ValueError("No valid JSON found in response")
            
        except json.JSONDecodeError as e:
            print(f"JSON parsing error: {e}")
            print(f"Content: {content}")
            raise Exception("Failed to parse research results")
