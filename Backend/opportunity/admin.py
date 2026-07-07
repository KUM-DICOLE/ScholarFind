# from django.contrib import admin
# from django.utils.html import format_html
# from django.utils.safestring import mark_safe
# from .models import Opportunity, Bookmark, ScrapeLog

# @admin.register(Opportunity)
# class OpportunityAdmin(admin.ModelAdmin):
#     list_display = (
#         'title', 'category', 'organization', 'type',
#         'study_level', 'host_country', 'deadline',
#         'match_score', 'source', 'renewable_badge'
#     )
#     list_filter = (
#         'category', 'type', 'study_level',
#         'host_country', 'source', 'renewable'
#     )
#     search_fields = ('title', 'organization', 'description', 'host_country', 'nationality_restriction')
#     ordering = ('-match_score', 'deadline')
#     readonly_fields = ('created_at', 'updated_at', 'last_scraped')
#     date_hierarchy = 'deadline'

#     fieldsets = (
#         ('Core Info', {
#             'fields': ('title', 'category', 'organization', 'description', 'url')
#         }),
#         ('Funding Details', {
#             'fields': ('type', 'amount', 'renewable', 'duration', 'study_level')
#         }),
#         ('Eligibility', {
#             'fields': ('gpa_required', 'nationality_restriction', 'host_country', 'major_keywords', 'eligibility')
#         }),
#         ('Benefits', {
#             'fields': ('benefits',)
#         }),
#         ('Match & Source', {
#             'fields': ('match_score', 'source', 'source_id', 'last_scraped')
#         }),
#         ('Timestamps', {
#             'fields': ('created_at', 'updated_at'),
#             'classes': ('collapse',)
#         }),
#     )

#     def renewable_badge(self, obj):
#         if obj.renewable:
#             return format_html('<span style="color: green; font-weight: bold;">{}</span>', mark_safe('✔ Yes'))
#         return format_html('<span style="color: #999;">{}</span>', mark_safe('✘ No'))
#     renewable_badge.short_description = 'Renewable'
#     renewable_badge.admin_order_field = 'renewable'


# @admin.register(Bookmark)
# class BookmarkAdmin(admin.ModelAdmin):
#     list_display = ('user', 'opportunity', 'created_at')
#     list_filter = ('created_at',)
#     search_fields = ('user__email', 'opportunity__title')
#     ordering = ('-created_at',)
#     readonly_fields = ('created_at',)


# @admin.register(ScrapeLog)
# class ScrapeLogAdmin(admin.ModelAdmin):
#     list_display = (
#         'source', 'status_badge', 'started_at',
#         'finished_at', 'items_found', 'items_saved', 'error_preview'
#     )
#     list_filter = ('source', 'status')
#     search_fields = ('source', 'error_msg')
#     ordering = ('-started_at',)
#     readonly_fields = ('started_at', 'finished_at', 'items_found', 'items_saved', 'error_msg')

#     def status_badge(self, obj):
#         colors = {
#             'running': 'blue',
#             'success': 'green',
#             'failed': 'red',
#             'partial': 'orange',
#         }
#         color = colors.get(obj.status, 'grey')
#         return format_html(
#             '<span style="color: {}; font-weight: bold;">{}</span>',
#             color, obj.status.upper()
#         )
#     status_badge.short_description = 'Status'
#     status_badge.admin_order_field = 'status'

#     def error_preview(self, obj):
#         if obj.error_msg:
#             return obj.error_msg[:60] + ('...' if len(obj.error_msg) > 60 else '')
#         return '—'
#     error_preview.short_description = 'Error'
    
from django.contrib import admin
from django.utils.html import format_html
from django.utils.safestring import mark_safe
from .models import Opportunity, Bookmark, ScrapeLog


@admin.register(Opportunity)
class OpportunityAdmin(admin.ModelAdmin):
    list_display = (
        'title', 'category', 'organization', 'type',
        'study_level', 'host_country', 'deadline',
        'match_score', 'source', 'renewable_badge'
    )
    list_filter = (
        'category', 'type', 'study_level',
        'host_country', 'source', 'renewable'
    )
    search_fields = ('title', 'organization', 'description', 'host_country', 'nationality_restriction')
    ordering = ('-match_score', 'deadline')
    readonly_fields = ('created_at', 'updated_at', 'last_scraped')
    date_hierarchy = 'deadline'

    fieldsets = (
        ('Core Info', {
            'fields': ('title', 'category', 'organization', 'description', 'url')
        }),
        ('Funding Details', {
            'fields': ('type', 'amount', 'renewable', 'duration', 'study_level')
        }),
        ('Eligibility', {
            'fields': ('gpa_required', 'nationality_restriction', 'host_country', 'major_keywords', 'eligibility')
        }),
        ('Benefits', {
            'fields': ('benefits',)
        }),
        ('Match & Source', {
            'fields': ('match_score', 'source', 'source_id', 'last_scraped')
        }),
        ('Timestamps', {
            'fields': ('created_at', 'updated_at'),
            'classes': ('collapse',)
        }),
    )

    def renewable_badge(self, obj):
        if obj.renewable:
            return format_html('<span style="color: green; font-weight: bold;">{}</span>', mark_safe('✔ Yes'))
        return format_html('<span style="color: #999;">{}</span>', mark_safe('✘ No'))
    renewable_badge.short_description = 'Renewable'
    renewable_badge.admin_order_field = 'renewable'


@admin.register(Bookmark)
class BookmarkAdmin(admin.ModelAdmin):
    list_display = ('user', 'opportunity', 'created_at')
    list_filter = ('created_at',)
    search_fields = ('user__email', 'opportunity__title')
    ordering = ('-created_at',)
    readonly_fields = ('created_at',)


@admin.register(ScrapeLog)
class ScrapeLogAdmin(admin.ModelAdmin):
    list_display = (
        'source', 'status_badge', 'started_at',
        'finished_at', 'items_found', 'items_saved', 'error_preview'
    )
    list_filter = ('source', 'status')
    search_fields = ('source', 'error_msg')
    ordering = ('-started_at',)
    readonly_fields = ('started_at', 'finished_at', 'items_found', 'items_saved', 'error_msg')

    def status_badge(self, obj):
        colors = {
            'running': 'blue',
            'success': 'green',
            'failed':  'red',
            'partial': 'orange',
        }
        color = colors.get(obj.status, 'grey')
        return format_html(
            '<span style="color: {}; font-weight: bold;">{}</span>',
            color, obj.status.upper()
        )
    status_badge.short_description = 'Status'
    status_badge.admin_order_field = 'status'

    def error_preview(self, obj):
        if obj.error_msg:
            return obj.error_msg[:60] + ('...' if len(obj.error_msg) > 60 else '')
        return '—'
    error_preview.short_description = 'Error'