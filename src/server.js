import { createApp } from './app.js';
import { config, validateConfig } from './config.js';

validateConfig();

const app = createApp();

app.listen(config.port, () => {
  console.log(`Auth API listening on port ${config.port}`);
});
