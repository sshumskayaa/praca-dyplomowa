from django.urls import path
from . import views

urlpatterns = [
    path('search/', views.search_locations, name='search_locations'),
    path('filters/', views.get_filter_options, name='get_filter_options'),
    path('pdf-page/', views.get_pdf_page, name='get_pdf_page'),
    path('pdf-search/', views.search_pdf_by_name, name='search_pdf_by_name'),
    path('<int:location_id>/', views.get_location, name='get_location'),
    path('<int:location_id>/comment/', views.add_comment, name='add_comment'),
    path('<int:location_id>/favorite/', views.toggle_favorite, name='toggle_favorite'),
    path('comment/<int:comment_id>/reaction/', views.toggle_reaction, name='toggle_reaction'),
]
