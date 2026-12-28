import {
  ApplicationRef,
  NgModule,
  platformCore,
  RendererFactory2,
  provideZonelessChangeDetection,
  ErrorHandler,
  ɵINJECTOR_SCOPE,
  ɵIMAGE_CONFIG,
  DOCUMENT,
  Provider,
  EnvironmentProviders,
} from '@angular/core';
import { Factory } from './renderer.js';

@NgModule({})
class TerminalModule {
  // The host is mounted explicitly after the injector is ready.
  ngDoBootstrap(_app: ApplicationRef) {}
}

export function startPlatform(
  factory: Factory,
  providers: (Provider | EnvironmentProviders)[],
) {
  return platformCore().bootstrapModule(TerminalModule, {
    applicationProviders: [
      // BrowserModule normally supplies the root scope. Keep version-sensitive tokens here.
      { provide: ɵINJECTOR_SCOPE, useValue: 'root' },
      {
        provide: ɵIMAGE_CONFIG,
        useValue: {
          disableImageSizeWarning: true,
          disableImageLazyLoadWarning: true,
        },
      },
      { provide: DOCUMENT, useValue: { head: null } },
      ErrorHandler,
      provideZonelessChangeDetection(),
      { provide: RendererFactory2, useValue: factory },
      ...providers,
    ],
  });
}
