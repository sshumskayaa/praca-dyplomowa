from django.http import JsonResponse, HttpResponse
from django.views.decorators.csrf import csrf_exempt
from django.views.decorators.http import require_http_methods
from django.db.models import Q, Count
from django.conf import settings
from .models import Location
from users_app.models import Comment, Favorite, User, Reaction
import json
import os
import random
import re
import pdfplumber
from pdf2image import convert_from_path
import io


def _generate_pdf_page():
    pdf_path = os.path.join(settings.BASE_DIR, 'django_project', 'knie.pdf')

    if not os.path.exists(pdf_path):
        return None

    try:
        with pdfplumber.open(pdf_path) as pdf:
            total_pages = len(pdf.pages)
            excluded_start = 10
            excluded_end = 20
            start_page = excluded_start + 1
            end_page = max(start_page, total_pages - excluded_end + 1)

            if start_page < end_page:
                available_pages = list(range(start_page, end_page))
                return random.choice(available_pages)
            else:
                return max(1, total_pages // 2)
    except Exception:
        return None


def _logical_to_pdf_page(logical_page: int) -> int:
    if logical_page < 132:
        return logical_page + 22
    return logical_page + 24


@require_http_methods(["GET"])
def search_locations(request):
    query = request.GET.get('q', '').strip()
    
    queryset = Location.objects.all()
    
    if query:
        queryset = queryset.filter(
            Q(name__istartswith=query)
        )

    locations = queryset[:50]
    
    results = [{
        'id': loc.id,
        'name': loc.name,
        'text': loc.text[:200],
        'district': loc.district,
    } for loc in locations]
    
    return JsonResponse({'results': results})


@require_http_methods(["GET"])
def get_location(request, location_id):
    try:
        location = Location.objects.get(id=location_id)

        pages = []
        for p in location.pages.all():
            pages.append({
                "logical_page": p.page,
                "pdf_page": _logical_to_pdf_page(p.page),
                "bboxes": p.bboxes or []
            })

        comments = Comment.objects.filter(location=location).select_related('user')

        user_id = request.GET.get('user_id')
        is_favorite = False
        if user_id:
            is_favorite = Favorite.objects.filter(
                user_id=user_id,
                location=location
            ).exists()

        comments_data = []
        for c in comments:
            reactions = (
                Reaction.objects
                .filter(comment=c)
                .values('emoji')
                .annotate(count=Count('emoji'))
            )
            reactions_dict = {r['emoji']: r['count'] for r in reactions}

            user_reactions = []
            if user_id:
                user_reactions = list(
                    Reaction.objects
                    .filter(comment=c, user_id=user_id)
                    .values_list('emoji', flat=True)
                )

            comments_data.append({
                'id': c.id,
                'user': c.user.nickname,
                'text': c.text,
                'created_at': c.created_at.isoformat(),
                'reactions': reactions_dict,
                'user_reactions': user_reactions
            })

        data = {
            'id': location.id,
            'name': location.name,
            'text': location.text,
            'district': location.district,
            'pages': pages,
            'is_favorite': is_favorite,
            'comments': comments_data
        }

        return JsonResponse(data)

    except Location.DoesNotExist:
        return JsonResponse({'error': 'Location not found'}, status=404)



@csrf_exempt
@require_http_methods(["POST"])
def add_comment(request, location_id):
    try:
        data = json.loads(request.body)
        user_id = data.get('user_id')
        text = data.get('text', '').strip()
        
        if not user_id or not text:
            return JsonResponse({'error': 'User ID and text required'}, status=400)
        
        user = User.objects.get(id=user_id, is_blocked=False)
        location = Location.objects.get(id=location_id)
        
        comment = Comment.objects.create(
            user=user,
            location=location,
            text=text
        )
        
        return JsonResponse({
            'success': True,
            'comment': {
                'id': comment.id,
                'user': comment.user.nickname,
                'text': comment.text,
                'created_at': comment.created_at.isoformat()
            }
        })
    except (User.DoesNotExist, Location.DoesNotExist):
        return JsonResponse({'error': 'User or location not found'}, status=404)
    except Exception as e:
        return JsonResponse({'error': str(e)}, status=500)


@csrf_exempt
@require_http_methods(["POST", "DELETE"])
def toggle_favorite(request, location_id):
    try:
        data = json.loads(request.body)
        user_id = data.get('user_id')
        
        if not user_id:
            return JsonResponse({'error': 'User ID required'}, status=400)
        
        user = User.objects.get(id=user_id, is_blocked=False)
        location = Location.objects.get(id=location_id)
        
        if request.method == 'POST':
            favorite, created = Favorite.objects.get_or_create(user=user, location=location)
            return JsonResponse({'success': True, 'is_favorite': True})
        else:
            Favorite.objects.filter(user=user, location=location).delete()
            return JsonResponse({'success': True, 'is_favorite': False})
            
    except (User.DoesNotExist, Location.DoesNotExist):
        return JsonResponse({'error': 'User or location not found'}, status=404)
    except Exception as e:
        return JsonResponse({'error': str(e)}, status=500)


@csrf_exempt
@require_http_methods(["POST"])
def toggle_reaction(request, comment_id):
    try:
        data = json.loads(request.body)
        user_id = data.get('user_id')
        emoji = data.get('emoji', '').strip()
        
        if not user_id or not emoji:
            return JsonResponse({'error': 'User ID and emoji required'}, status=400)
        
        user = User.objects.get(id=user_id, is_blocked=False)
        comment = Comment.objects.get(id=comment_id)
        
        reaction = Reaction.objects.filter(user=user, comment=comment, emoji=emoji).first()
        
        if reaction:
            reaction.delete()
            added = False
        else:
            Reaction.objects.create(user=user, comment=comment, emoji=emoji)
            added = True
        
        reactions = Reaction.objects.filter(comment=comment).values('emoji').annotate(count=Count('emoji'))
        reactions_dict = {r['emoji']: r['count'] for r in reactions}
        
        return JsonResponse({
            'success': True,
            'added': added,
            'reactions': reactions_dict
        })
            
    except (User.DoesNotExist, Comment.DoesNotExist):
        return JsonResponse({'error': 'User or comment not found'}, status=404)
    except Exception as e:
        return JsonResponse({'error': str(e)}, status=500)


@require_http_methods(["GET"])
def get_filter_options(request):
    regions = Location.objects.exclude(region__isnull=True).exclude(region='').values_list('region', flat=True).distinct()
    periods = Location.objects.exclude(period__isnull=True).exclude(period='').values_list('period', flat=True).distinct()
    
    object_type_translations = {
        'village': {'en': 'Village', 'pl': 'Wieś'},
        'town': {'en': 'Town', 'pl': 'Miasteczko'},
        'city': {'en': 'City', 'pl': 'Miasto'},
        'estate': {'en': 'Estate', 'pl': 'Majątek'},
        'settlement': {'en': 'Settlement', 'pl': 'Osada'},
    }
    
    return JsonResponse({
        'object_types': [
            {
                'value': choice[0], 
                'label_en': object_type_translations.get(choice[0], {}).get('en', choice[1]),
                'label_pl': object_type_translations.get(choice[0], {}).get('pl', choice[1])
            } for choice in Location.OBJECT_TYPE_CHOICES
        ],
        'regions': sorted(list(set(regions))),
        'periods': sorted(list(set(periods)))
    })


@require_http_methods(["GET"])
def get_pdf_page(request):
    page_number = request.GET.get('page', '').strip()

    if not page_number or not page_number.isdigit():
        return JsonResponse({'error': 'Page number required'}, status=400)

    page_number = int(page_number)
    pdf_path = os.path.join(settings.BASE_DIR, 'django_project', 'knie.pdf')

    if not os.path.exists(pdf_path):
        return JsonResponse({'error': 'PDF file not found'}, status=404)

    try:
        with pdfplumber.open(str(pdf_path)) as pdf:
            total_pages = len(pdf.pages)

            if not (1 <= page_number <= total_pages):
                return JsonResponse({'error': f'Page out of range (1..{total_pages})'}, status=400)

            page_obj = pdf.pages[page_number - 1]

            page_image = page_obj.to_image(resolution=300).original

            buffer = io.BytesIO()
            page_image.save(buffer, format='PNG')
            buffer.seek(0)

            response = HttpResponse(buffer.getvalue(), content_type='image/png')
            response['X-Page-Number'] = str(page_number)
            response['Access-Control-Expose-Headers'] = 'X-Page-Number'
            return response

    except Exception as exc:
        return JsonResponse({'error': f'Error processing PDF: {str(exc)}'}, status=500)


@require_http_methods(["GET"])
def search_pdf_by_name(request):
    location_name = request.GET.get('name', '').strip()
    
    if not location_name:
        return JsonResponse({'error': 'Location name required'}, status=400)
    
    pdf_path = os.path.join(settings.BASE_DIR, 'django_project', 'knie.pdf')
    
    if not os.path.exists(pdf_path):
        return JsonResponse({'error': 'PDF file not found'}, status=404)
    
    try:
        def normalize_text(text):
            text = re.sub(r'[^\w\s]', '', text.lower())
            text = re.sub(r'\s+', ' ', text).strip()
            return text
        
        with pdfplumber.open(pdf_path) as pdf:
            total_pages = len(pdf.pages)
            search_name_normalized = normalize_text(location_name)
            search_words = search_name_normalized.split()
            
            for page_num in range(total_pages):
                page = pdf.pages[page_num]
                text = page.extract_text()
                
                if not text:
                    continue
                
                text_normalized = normalize_text(text)
                if any(word in text_normalized.split() for word in search_words):
                    found_page = page_num + 1
                    
                    images = convert_from_path(pdf_path, first_page=found_page, last_page=found_page, dpi=100)
                    
                    if images:
                        img = images[0]
                        buffer = io.BytesIO()
                        img.save(buffer, format='PNG', compress_level=6)
                        buffer.seek(0)
                        
                        response = HttpResponse(buffer.getvalue(), content_type='image/png')
                        response['X-Page-Number'] = found_page
                        response['X-Found'] = 'true'
                        response['Access-Control-Expose-Headers'] = 'X-Page-Number, X-Found'
                        return response
            
            return JsonResponse({'found': False, 'message': 'Page not found for this location'}, status=404)
        
    except Exception as e:
        return JsonResponse({'error': f'Error searching PDF: {str(e)}'}, status=500)
