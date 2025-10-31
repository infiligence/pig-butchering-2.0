import EventEmitter from 'eventemitter3';
import { EventMap } from './types';

class EventBus extends EventEmitter<EventMap> {
  constructor() {
    super();
  }

  emitWatermarkEcho(data: EventMap['wm_echo_detected']) {
    this.emit('wm_echo_detected', data);
  }

  emitPADAlert(data: EventMap['pad_alert']) {
    this.emit('pad_alert', data);
  }

  emitSBOMUpdate(data: EventMap['sbom_updated']) {
    this.emit('sbom_updated', data);
  }

  emitTrustRescore(data: EventMap['trust_rescored']) {
    this.emit('trust_rescored', data);
  }
}

// Singleton instance for the demo
export const eventBus = new EventBus();

