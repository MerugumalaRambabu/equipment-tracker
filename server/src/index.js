import { config } from './config.js';
import { createApp } from './app.js';

const { server } = createApp(config);
server.listen(config.port, () => {
  console.log(`Equipment Tracker running on http://localhost:${config.port}`);
});
