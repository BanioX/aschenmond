/** Kurzschreibweise für Dialoge: n() = Knoten, o() = Antwort, bye() = Gespräch beenden. */
import type { DlgNode, DlgOpt } from '../../../core/story';

type NodeExtra = Omit<DlgNode, 'id' | 'who' | 'text'>;
type OptExtra = Omit<DlgOpt, 'text' | 'to'>;

export const n = (id: string, who: string, de: string, en: string, x: NodeExtra = {}): DlgNode => ({ id, who, text: [de, en], ...x });
export const o = (de: string, en: string, to?: string, x: OptExtra = {}): DlgOpt => (to ? { text: [de, en], to, ...x } : { text: [de, en], ...x });
export const bye = (de = 'Leb wohl.', en = 'Farewell.', x: OptExtra = {}): DlgOpt => ({ text: [de, en], tone: 'leave', ...x });
