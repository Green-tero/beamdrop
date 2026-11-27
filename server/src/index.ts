import { createSignalingServer } from './app.js';

const PORT = parseInt(process.env.PORT || '3000', 10);
const HOST = process.env.HOST || '0.0.0.0';

const { server } = createSignalingServer();

server.listen(PORT, HOST, () => {
  console.log(`[beamdrop] signaling server listening on http://${HOST}:${PORT}`);
});
