"""
Document Parser Service
Parses various document formats to extract treatment information.
Supports: Excel, CSV, PDF, Word, and plain text files.
"""
import pandas as pd
import io
from openpyxl import load_workbook
from docx import Document
from PyPDF2 import PdfReader
from services.ai_service import AIService


class DocumentParser:
    """Parse documents and extract treatment data"""
    
    def __init__(self):
        self.ai_service = AIService()
    
    def parse_excel(self, file_content):
        """
        Parse Excel file and extract treatments.
        Assumes first row is headers, subsequent rows are treatments.
        """
        try:
            # Read Excel file
            df = pd.read_excel(io.BytesIO(file_content))
            
            # Convert to list of treatments
            treatments = []
            
            for index, row in df.iterrows():
                # Try to extract treatment information from columns
                treatment = {}
                
                # Common column name variations
                name_columns = ['name', 'treatment', 'treatment_name', 'drug', 'medication']
                category_columns = ['category', 'type', 'treatment_type', 'class']
                notes_columns = ['notes', 'description', 'details', 'info', 'information']
                
                # Extract name
                for col in df.columns:
                    col_lower = str(col).lower()
                    if any(name in col_lower for name in name_columns):
                        treatment['name'] = str(row[col])
                        break
                
                # If no name found, use first column
                if 'name' not in treatment:
                    treatment['name'] = str(row[df.columns[0]])
                
                # Extract category
                for col in df.columns:
                    col_lower = str(col).lower()
                    if any(cat in col_lower for cat in category_columns):
                        treatment['category'] = self._normalize_category(str(row[col]))
                        break
                
                # If no category found, default to 'Standard of Care'
                if 'category' not in treatment:
                    treatment['category'] = 'Standard of Care'
                
                # Extract notes (combine all other columns)
                notes_parts = []
                for col in df.columns:
                    col_lower = str(col).lower()
                    if any(note in col_lower for note in notes_columns):
                        notes_parts.append(str(row[col]))
                
                treatment['notes'] = ' | '.join(notes_parts) if notes_parts else ''
                
                # Only add if name is not empty or NaN
                if treatment['name'] and treatment['name'] != 'nan':
                    treatments.append(treatment)
            
            return treatments
            
        except Exception as e:
            print(f"Error parsing Excel: {e}")
            raise Exception(f"Failed to parse Excel file: {str(e)}")
    
    def parse_csv(self, file_content):
        """
        Parse CSV file and extract treatments.
        Similar logic to Excel parsing.
        """
        try:
            # Read CSV file with various delimiters
            df = pd.read_csv(io.BytesIO(file_content), sep=None, engine='python')
            
            # Use same logic as Excel
            treatments = []
            
            for index, row in df.iterrows():
                treatment = {}
                
                # Extract name (first column by default)
                treatment['name'] = str(row[df.columns[0]])
                
                # Extract category if present
                category_columns = ['category', 'type', 'treatment_type', 'class']
                for col in df.columns:
                    col_lower = str(col).lower()
                    if any(cat in col_lower for cat in category_columns):
                        treatment['category'] = self._normalize_category(str(row[col]))
                        break
                
                if 'category' not in treatment:
                    treatment['category'] = 'Standard of Care'
                
                # Combine other columns as notes
                notes_parts = [str(row[col]) for col in df.columns[1:] if str(row[col]) != 'nan']
                treatment['notes'] = ' | '.join(notes_parts)
                
                if treatment['name'] and treatment['name'] != 'nan':
                    treatments.append(treatment)
            
            return treatments
            
        except Exception as e:
            print(f"Error parsing CSV: {e}")
            raise Exception(f"Failed to parse CSV file: {str(e)}")
    
    def parse_pdf(self, file_content):
        """
        Parse PDF file and extract treatments using AI.
        Extracts text and uses AI to structure it into treatments.
        """
        try:
            # Read PDF and extract text
            pdf_reader = PdfReader(io.BytesIO(file_content))
            text = ""
            
            for page in pdf_reader.pages:
                text += page.extract_text() + "\n"
            
            # Use AI to extract structured treatment data
            treatments = self._extract_treatments_with_ai(text)
            
            return treatments
            
        except Exception as e:
            print(f"Error parsing PDF: {e}")
            raise Exception(f"Failed to parse PDF file: {str(e)}")
    
    def parse_word(self, file_content):
        """
        Parse Word document and extract treatments using AI.
        Extracts paragraphs and uses AI to structure them.
        """
        try:
            # Read Word document
            doc = Document(io.BytesIO(file_content))
            
            # Extract all text from paragraphs
            text = "\n".join([paragraph.text for paragraph in doc.paragraphs if paragraph.text.strip()])
            
            # Use AI to extract structured treatment data
            treatments = self._extract_treatments_with_ai(text)
            
            return treatments
            
        except Exception as e:
            print(f"Error parsing Word document: {e}")
            raise Exception(f"Failed to parse Word document: {str(e)}")
    
    def parse_text(self, file_content):
        """
        Parse plain text file and extract treatments using AI.
        """
        try:
            # Decode text content
            text = file_content.decode('utf-8')
            
            # Use AI to extract structured treatment data
            treatments = self._extract_treatments_with_ai(text)
            
            return treatments
            
        except Exception as e:
            print(f"Error parsing text file: {e}")
            raise Exception(f"Failed to parse text file: {str(e)}")
    
    def _extract_treatments_with_ai(self, text):
        """
        Use AI to extract structured treatment data from unstructured text.
        """
        if not self.ai_service.is_configured():
            # Fallback: simple line-by-line parsing
            return self._simple_text_extraction(text)
        
        try:
            # Use AI service to structure the data
            treatments = self.ai_service.extract_treatments_from_text(text)
            return treatments
        except Exception as e:
            print(f"AI extraction failed, using simple extraction: {e}")
            return self._simple_text_extraction(text)
    
    def _simple_text_extraction(self, text):
        """
        Fallback method: Simple line-by-line treatment extraction.
        Each non-empty line becomes a treatment.
        """
        treatments = []
        lines = text.split('\n')
        
        for line in lines:
            line = line.strip()
            if line and len(line) > 2:  # Skip very short lines
                treatments.append({
                    'name': line,
                    'category': 'Standard of Care',
                    'notes': ''
                })
        
        return treatments
    
    def _normalize_category(self, category_str):
        """
        Normalize category names to match the UI categories.
        """
        category_lower = category_str.lower()
        
        if any(word in category_lower for word in ['standard', 'soc', 'care']):
            return 'Standard of Care'
        elif any(word in category_lower for word in ['lifestyle', 'life']):
            return 'Lifestyle'
        elif any(word in category_lower for word in ['off-label', 'offlabel', 'off label']):
            return 'Off-Label Drugs'
        elif any(word in category_lower for word in ['supplement', 'supp']):
            return 'Supplements'
        else:
            return 'Standard of Care'  # Default
