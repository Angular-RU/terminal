import {
    type ApplicationRef,
    type DoBootstrap,
    DOCUMENT,
    type EnvironmentProviders,
    ErrorHandler,
    NgModule,
    type NgModuleRef,
    ɵIMAGE_CONFIG,
    ɵINJECTOR_SCOPE,
    platformCore,
    type Provider,
    provideZonelessChangeDetection,
    RendererFactory2,
} from '@angular/core';

import {type Factory} from './renderer.js';

@NgModule({})
class TerminalModule implements DoBootstrap {
    // The host is mounted explicitly after the injector is ready.
    // eslint-disable-next-line @angular-eslint/no-empty-lifecycle-method
    public ngDoBootstrap(_app: ApplicationRef): void {}
}

export async function startPlatform(
    factory: Factory,
    providers: Array<EnvironmentProviders | Provider>,
): Promise<NgModuleRef<TerminalModule>> {
    return platformCore().bootstrapModule(TerminalModule, {
        applicationProviders: [
            // BrowserModule normally supplies the root scope. Keep version-sensitive tokens here.
            {provide: ɵINJECTOR_SCOPE, useValue: 'root'},
            {
                provide: ɵIMAGE_CONFIG,
                useValue: {
                    disableImageSizeWarning: true,
                    disableImageLazyLoadWarning: true,
                },
            },
            {provide: DOCUMENT, useValue: {head: null}},
            ErrorHandler,
            provideZonelessChangeDetection(),
            {provide: RendererFactory2, useValue: factory},
            ...providers,
        ],
    });
}
