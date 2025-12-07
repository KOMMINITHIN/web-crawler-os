from textblob import TextBlob
import nltk
from collections import Counter

class ContentAnalyzer:
    def __init__(self):
        # Download required NLTK data
        try:
            nltk.data.find('tokenizers/punkt')
        except LookupError:
            nltk.download('punkt')
        
        try:
            nltk.data.find('corpora/stopwords')
        except LookupError:
            nltk.download('stopwords')
    
    def analyze_text(self, text):
        """Analyze text content"""
        analysis = {}
        
        # Sentiment analysis
        try:
            blob = TextBlob(text)
            analysis['sentiment'] = {
                'polarity': blob.sentiment.polarity,
                'subjectivity': blob.sentiment.subjectivity
            }
        except Exception as e:
            analysis['sentiment'] = {'polarity': 0, 'subjectivity': 0}
            
        # Language detection (Removed unreliable TextBlob detection)
        # Using a simple heuristic or skipping to avoid API errors
        analysis['language'] = 'en'  # Defaulting to en or skipping
            
        # Word frequency
        try:
            words = blob.words.lower()
            stop_words = set(nltk.corpus.stopwords.words('english'))
            filtered_words = [word for word in words if word.isalpha() and word not in stop_words]
            analysis['word_frequency'] = Counter(filtered_words).most_common(10)
        except Exception as e:
            analysis['word_frequency'] = []
            
        # Readability
        try:
            analysis['readability'] = self._calculate_readability(text)
        except Exception as e:
            analysis['readability'] = 0
        
        return analysis
    
    def _calculate_readability(self, text):
        """Calculate readability score"""
        try:
            sentences = len(TextBlob(text).sentences)
            words = len(TextBlob(text).words)
            
            if sentences == 0:
                return 0
            
            # Simple readability metric (words per sentence)
            return words / sentences
        except:
            return 0