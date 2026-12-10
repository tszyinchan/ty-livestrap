import { bootstrapApplication } from '@angular/platform-browser';
import { appConfig } from './app/app.config';
import { App } from './app/app';

bootstrapApplication(App, appConfig).catch((err: unknown) => {
  // Documented exception: nothing else can report a failure before the app boots.
  // eslint-disable-next-line no-console
  console.error(err);
});
