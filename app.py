import time
import urllib.request
import xml.etree.ElementTree as ET
from bs4 import BeautifulSoup
from flask import Flask, jsonify, render_template, request

app = Flask(__name__)

FEED_URL = "https://docs.cloud.google.com/feeds/bigquery-release-notes.xml"

# In-memory cache for feed data
_cached_updates = None
_last_fetch_time = 0
CACHE_DURATION_SEC = 300  # 5 minutes

def fetch_and_parse_feed():
    """Fetches the XML RSS feed and parses it into structured updates."""
    # Fetch feed
    req = urllib.request.Request(
        FEED_URL, 
        headers={'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'}
    )
    with urllib.request.urlopen(req, timeout=15) as response:
        xml_data = response.read()
    
    root = ET.fromstring(xml_data)
    ns = "{http://www.w3.org/2005/Atom}"
    
    parsed_updates = []
    entries = root.findall(f"{ns}entry")
    
    for entry in entries:
        date_str = entry.find(f"{ns}title").text
        updated_str = entry.find(f"{ns}updated").text
        entry_id = entry.find(f"{ns}id").text
        content_el = entry.find(f"{ns}content")
        content_html = content_el.text if content_el is not None else ""
        
        soup = BeautifulSoup(content_html, 'html.parser')
        
        # Ensure all links open in a new tab
        for a in soup.find_all('a'):
            a['target'] = '_blank'
            a['rel'] = 'noopener noreferrer'
            # If link is relative, prefix it (though feed links are mostly absolute)
            if a.get('href') and a['href'].startswith('/'):
                a['href'] = 'https://cloud.google.com' + a['href']
                
        h3s = soup.find_all('h3')
        if not h3s:
            # If no subheadings are present, treat the entire entry as one general update
            text_content = soup.get_text().strip()
            parsed_updates.append({
                "id": entry_id,
                "date": date_str,
                "updated": updated_str,
                "type": "General",
                "html": str(soup),
                "text": text_content
            })
            continue
            
        current_type = None
        current_html_parts = []
        update_idx = 0
        
        # We walk through elements to group them under their respective h3 headers
        for element in soup.contents:
            if element.name == 'h3':
                # Save previous update if exists
                if current_type is not None and current_html_parts:
                    html_content = "".join(str(e) for e in current_html_parts).strip()
                    temp_soup = BeautifulSoup(html_content, 'html.parser')
                    text_content = temp_soup.get_text().strip()
                    parsed_updates.append({
                        "id": f"{entry_id}#{update_idx}",
                        "date": date_str,
                        "updated": updated_str,
                        "type": current_type,
                        "html": html_content,
                        "text": text_content
                    })
                    update_idx += 1
                current_type = element.get_text().strip()
                current_html_parts = []
            elif current_type is not None:
                current_html_parts.append(element)
                
        # Append the final update in this entry
        if current_type is not None and current_html_parts:
            html_content = "".join(str(e) for e in current_html_parts).strip()
            temp_soup = BeautifulSoup(html_content, 'html.parser')
            text_content = temp_soup.get_text().strip()
            parsed_updates.append({
                "id": f"{entry_id}#{update_idx}",
                "date": date_str,
                "updated": updated_str,
                "type": current_type,
                "html": html_content,
                "text": text_content
            })
            
    return parsed_updates

@app.route('/')
def index():
    return render_template('index.html')

@app.route('/api/updates')
def get_updates():
    global _cached_updates, _last_fetch_time
    
    force_refresh = request.args.get('refresh', 'false').lower() == 'true'
    current_time = time.time()
    
    if force_refresh or _cached_updates is None or (current_time - _last_fetch_time > CACHE_DURATION_SEC):
        try:
            updates = fetch_and_parse_feed()
            _cached_updates = updates
            _last_fetch_time = current_time
        except Exception as e:
            # If fetch fails but we have cached data, fall back to it
            if _cached_updates is not None:
                return jsonify({
                    "status": "warning",
                    "message": f"Failed to refresh feed: {str(e)}. Displaying cached data.",
                    "updates": _cached_updates
                })
            return jsonify({
                "status": "error",
                "message": f"Failed to load feed: {str(e)}"
            }), 500
            
    return jsonify({
        "status": "success",
        "updates": _cached_updates
    })

if __name__ == '__main__':
    app.run(host='127.0.0.1', port=5000, debug=True)
