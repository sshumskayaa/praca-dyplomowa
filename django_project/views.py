from django.http import HttpResponse, Http404
from django.conf import settings
import os

def serve_frontend(request, page='index.html'):
    page = page.split('?')[0]
    
    if not page.endswith('.html'):
        page += '.html'
    
    file_path = os.path.join(settings.BASE_DIR, 'client', page)
    
    if os.path.exists(file_path):
        with open(file_path, 'r', encoding='utf-8') as f:
            return HttpResponse(f.read(), content_type='text/html')
    
    raise Http404(f"Page {page} not found")
