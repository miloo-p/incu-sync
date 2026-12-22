import { bootstrapApplication } from '@angular/platform-browser';
import { App } from './app/app';
import { appConfig } from './app/app.config';

/**
 * Initializes the global Angular execution context and bootstraps the primary application root component.
 * Injects core dependency providers, establishes the root routing matrix, and mounts the
 * standalone component tree to the primary DOM boundary.
 *
 * Intercepts and logs structural initialization faults during the asynchronous mounting sequence
 * to prevent silent runtime execution failures.
 */
bootstrapApplication(App, appConfig).catch((err) => console.error(err));
