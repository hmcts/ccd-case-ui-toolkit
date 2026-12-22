import 'zone.js';
import { Component, importProvidersFrom, inject } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { AuthService, HeadersModule } from '@hmcts/ccd-case-ui-toolkit';
import { AbstractAppConfig } from '@hmcts/ccd-case-ui-toolkit/core';
import { RpxTranslationConfig, RpxTranslationModule } from 'rpx-xui-translation';

@Component({
  selector: 'consumer-root',
  imports: [HeadersModule],
  template: '<cut-header-bar title="Packaged toolkit consumer" username="consumer@example.test" />'
})
class ConsumerRoot {
  constructor() {
    // AuthService must resolve the config registered through the /core entry point below.
    inject(AuthService);
  }
}

bootstrapApplication(ConsumerRoot, {
  providers: [
    AuthService,
    { provide: AbstractAppConfig, useValue: {} },
    importProvidersFrom(RpxTranslationModule.forRoot(new RpxTranslationConfig()))
  ]
});
