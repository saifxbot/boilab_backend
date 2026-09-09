import { MiddlewareConsumer, Module, NestModule } from '@nestjs/common';
import { APP_FILTER, APP_GUARD, APP_INTERCEPTOR } from '@nestjs/core';
import { AppConfigModule } from '@app/config/config.module';
import { AuthModule } from '@app/auth/auth.module';
import { JwtAuthGuard } from '@app/auth/jwt-auth.guard';
import { RolesGuard } from '@app/auth/roles.guard';
import { PermissionsGuard } from '@app/auth/permissions.guard';
import { AuditModule } from '@app/audit/audit.module';
import { AccessPolicyModule } from '@app/access-policy/access-policy.module';
import { CacheModule } from '@app/cache/cache.module';
import { CachePolicyInterceptor } from '@app/cache/cache-policy.interceptor';
import { DatabaseModule } from '@app/database/database.module';
import { RedisModule } from '@app/redis/redis.module';
import { StorageModule } from '@app/storage/storage.module';
import { QueueModule } from '@app/queue/queue.module';
import { RateLimitModule } from '@app/rate-limit/rate-limit.module';
import { RateLimitGuard } from '@app/rate-limit/rate-limit.guard';
import { ObservabilityModule } from '@app/observability/observability.module';
import { IdempotencyModule } from '@app/idempotency/idempotency.module';
import { IdempotencyGuard } from '@app/idempotency/idempotency.guard';
import { ConcurrencyModule } from '@app/concurrency/concurrency.module';
import { IfMatchGuard } from '@app/concurrency/if-match.guard';
import { DomainEventsModule } from '@app/domain-events/domain-events.module';
import { NotificationsInfrastructureModule } from '@app/notifications/notifications.module';
import { EpubModule } from '@app/epub/epub.module';
import { RequestIdMiddleware } from '@app/common/middleware/request-id.middleware';
import { GlobalExceptionFilter } from '@app/common/filters/global-exception.filter';
import { ResponseEnvelopeInterceptor } from '@app/common/interceptors/response-envelope.interceptor';
import { RequestLoggingInterceptor } from '@app/common/interceptors/request-logging.interceptor';
import { HealthModule } from './modules/health/health.module';
import { BootstrapModule } from './modules/bootstrap/bootstrap.module';
import { LegalModule } from './modules/legal/legal.module';
import { IdentityModule } from './modules/identity/identity.module';
import { PreferencesModule } from './modules/preferences/preferences.module';
import { HomeModule } from './modules/home/home.module';
import { CollectionsModule } from './modules/collections/collections.module';
import { CatalogModule } from './modules/catalog/catalog.module';
import { TaxonomyModule } from './modules/taxonomy/taxonomy.module';
import { AuthorsModule } from './modules/authors/authors.module';
import { TranslatorsModule } from './modules/translators/translators.module';
import { SeriesModule } from './modules/series/series.module';
import { LanguagesModule } from './modules/languages/languages.module';
import { PublishersModule } from './modules/publishers/publishers.module';
import { SearchModule } from './modules/search/search.module';
import { ReaderAccessModule } from './modules/reader-access/reader-access.module';
import { LibraryModule } from './modules/library/library.module';
import { AnnotationsModule } from './modules/annotations/annotations.module';
import { FeedbackModule } from './modules/feedback/feedback.module';
import { DevicesModule } from './modules/devices/devices.module';
import { ReaderNotificationsModule } from './modules/notifications/notifications.module';
import { AnalyticsEventsModule } from './modules/analytics-events/analytics-events.module';
import { AdminDashboardModule } from './modules/admin-dashboard/admin-dashboard.module';
import { AdminJobsModule } from './modules/admin-jobs/admin-jobs.module';
import { AdminBooksModule } from './modules/admin-books/admin-books.module';
import { AdminUploadsModule } from './modules/admin-uploads/admin-uploads.module';
import { AdminHomeModule } from './modules/admin-home/admin-home.module';
import { AdminCollectionsModule } from './modules/admin-collections/admin-collections.module';
import { AdminTaxonomyModule } from './modules/admin-taxonomy/admin-taxonomy.module';
import { AdminAuthorsModule } from './modules/admin-authors/admin-authors.module';
import { AdminTranslatorsModule } from './modules/admin-translators/admin-translators.module';
import { AdminSeriesModule } from './modules/admin-series/admin-series.module';
import { AdminLanguagesModule } from './modules/admin-languages/admin-languages.module';
import { AdminPublishersModule } from './modules/admin-publishers/admin-publishers.module';
import { AdminFeedbackModule } from './modules/admin-feedback/admin-feedback.module';
import { AdminFeedbackCategoriesModule } from './modules/admin-feedback-categories/admin-feedback-categories.module';
import { AdminUsersModule } from './modules/admin-users/admin-users.module';
import { AdminStaffModule } from './modules/admin-staff/admin-staff.module';
import { AdminAuditModule } from './modules/admin-audit/admin-audit.module';
import { AdminAnalyticsModule } from './modules/admin-analytics/admin-analytics.module';
import { AdminConfigModule } from './modules/admin-config/admin-config.module';
import { AdminLegalModule } from './modules/admin-legal/admin-legal.module';
import { AdminNotificationsModule } from './modules/admin-notifications/admin-notifications.module';
import { PublishingScheduleModule } from './modules/publishing-schedule/publishing-schedule.module';
import { OperationsModule } from './modules/operations/operations.module';
import { CommerceModule } from './modules/commerce/commerce.module';


@Module({
  imports: [
    AppConfigModule, AuthModule, AuditModule, AccessPolicyModule, CacheModule, DatabaseModule, RedisModule, StorageModule, QueueModule, RateLimitModule, ObservabilityModule, IdempotencyModule, ConcurrencyModule, DomainEventsModule, NotificationsInfrastructureModule, EpubModule, HealthModule, BootstrapModule, LegalModule, IdentityModule, PreferencesModule, HomeModule, CollectionsModule, CatalogModule, TaxonomyModule, AuthorsModule, TranslatorsModule, SeriesModule, LanguagesModule, PublishersModule, SearchModule, ReaderAccessModule, LibraryModule, AnnotationsModule, FeedbackModule, DevicesModule, ReaderNotificationsModule, AnalyticsEventsModule, AdminDashboardModule, AdminJobsModule, AdminBooksModule, AdminUploadsModule, AdminHomeModule, AdminCollectionsModule, AdminTaxonomyModule, AdminAuthorsModule, AdminTranslatorsModule, AdminSeriesModule, AdminLanguagesModule, AdminPublishersModule, AdminFeedbackModule, AdminFeedbackCategoriesModule, AdminUsersModule, AdminStaffModule, AdminAuditModule, AdminAnalyticsModule, AdminConfigModule, AdminLegalModule, AdminNotificationsModule, PublishingScheduleModule, OperationsModule, CommerceModule
  ],
  providers: [
    { provide: APP_GUARD, useClass: JwtAuthGuard },
    { provide: APP_GUARD, useClass: RolesGuard },
    { provide: APP_GUARD, useClass: PermissionsGuard },
    { provide: APP_GUARD, useClass: RateLimitGuard },
    { provide: APP_GUARD, useClass: IdempotencyGuard },
    { provide: APP_GUARD, useClass: IfMatchGuard },
    { provide: APP_FILTER, useClass: GlobalExceptionFilter },
    { provide: APP_INTERCEPTOR, useClass: RequestLoggingInterceptor },
    { provide: APP_INTERCEPTOR, useClass: CachePolicyInterceptor },
    { provide: APP_INTERCEPTOR, useClass: ResponseEnvelopeInterceptor },
  ],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    consumer.apply(RequestIdMiddleware).forRoutes('{*splat}');
  }
}
