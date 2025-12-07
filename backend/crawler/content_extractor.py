import re
import json
from bs4 import BeautifulSoup
from urllib.parse import urljoin

class ContentExtractor:
    def __init__(self):
        # Define extraction rules
        self.extraction_rules = {
            'text': self._extract_text,
            'json_ld': self._extract_json_ld,
            'images': self._extract_images,
            'links': self._extract_links,
            'metadata': self._extract_metadata,
            'headings': self._extract_headings,
            'tables': self._extract_tables,
            'lists': self._extract_lists,
            'emails': self._extract_emails,
            'phone_numbers': self._extract_phone_numbers
        }
    
    def extract(self, soup, url, content_types):
        """
        Extract specified content types from a page
        content_types: List of content types to extract
        """
        extracted = {}
        
        # Sort content types to ensure non-destructive extractors run first
        # json_ld needs scripts, so it must run before text (which removes scripts)
        sorted_types = sorted(content_types, key=lambda x: 0 if x == 'json_ld' else 1 if x != 'text' else 2)
        
        for content_type in sorted_types:
            if content_type in self.extraction_rules:
                extracted[content_type] = self.extraction_rules[content_type](soup, url)
        
        return extracted
    
    def _extract_json_ld(self, soup, url):
        """Extract JSON-LD structured data"""
        data = []
        for script in soup.find_all('script', type='application/ld+json'):
            try:
                content = script.string
                if content:
                    json_content = json.loads(content)
                    data.append(json_content)
            except (json.JSONDecodeError, TypeError):
                continue
        return data
    
    def _extract_text(self, soup, url):
        """Extract main text content"""
        # Remove script and style elements
        for script in soup(["script", "style", "noscript", "iframe", "svg", "header", "footer", "nav", "aside"]):
            script.extract()
        
        # Try to find main content area
        main_content = soup.find('main') or \
                       soup.find('article') or \
                       soup.find('div', id=re.compile(r'main|content|body', re.I)) or \
                       soup.find('div', class_=re.compile(r'main|content|body', re.I))
        
        target = main_content if main_content else soup
        
        # Get text
        text = target.get_text(separator=' ')
        
        # Clean up text
        lines = (line.strip() for line in text.splitlines())
        chunks = (phrase.strip() for line in lines for phrase in line.split("  "))
        text = ' '.join(chunk for chunk in chunks if chunk)
        
        return text
    
    def _extract_images(self, soup, url):
        """Extract all images with their sources"""
        images = []
        for img in soup.find_all('img'):
            src = img.get('src')
            if src:
                # Convert relative URLs to absolute
                absolute_url = urljoin(url, src)
                alt = img.get('alt', '')
                images.append({
                    'src': absolute_url,
                    'alt': alt
                })
        return images
    
    def _extract_links(self, soup, url):
        """Extract all links with their text"""
        links = []
        for a in soup.find_all('a', href=True):
            href = a.get('href')
            if href:
                # Convert relative URLs to absolute
                absolute_url = urljoin(url, href)
                text = a.get_text(strip=True)
                links.append({
                    'url': absolute_url,
                    'text': text
                })
        return links
    
    def _extract_metadata(self, soup, url):
        """Extract page metadata"""
        metadata = {}
        
        # Title
        title_tag = soup.find('title')
        if title_tag:
            metadata['title'] = title_tag.get_text()
        
        # Meta tags
        for meta in soup.find_all('meta'):
            name = meta.get('name') or meta.get('property')
            content = meta.get('content')
            if name and content:
                metadata[name] = content
        
        return metadata
    
    def _extract_headings(self, soup, url):
        """Extract all headings"""
        headings = {}
        for level in range(1, 7):
            headings[f'h{level}'] = [h.get_text(strip=True) for h in soup.find_all(f'h{level}')]
        return headings
    
    def _extract_tables(self, soup, url):
        """Extract all tables as HTML"""
        tables = []
        for table in soup.find_all('table'):
            tables.append(str(table))
        return tables
    
    def _extract_lists(self, soup, url):
        """Extract all lists"""
        lists = []
        for list_type in ['ul', 'ol']:
            for lst in soup.find_all(list_type):
                items = [li.get_text(strip=True) for li in lst.find_all('li')]
                lists.append({
                    'type': list_type,
                    'items': items
                })
        return lists
    
    def _extract_emails(self, soup, url):
        """Extract email addresses"""
        text = soup.get_text()
        email_pattern = r'\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b'
        return re.findall(email_pattern, text)
    
    def _extract_phone_numbers(self, soup, url):
        """Extract phone numbers"""
        text = soup.get_text()
        # Simple pattern for phone numbers
        phone_pattern = r'(\+?\d{1,3}[-.\s]?)?\(?\d{3}\)?[-.\s]?\d{3}[-.\s]?\d{4}'
        return re.findall(phone_pattern, text)