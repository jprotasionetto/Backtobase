import { acesso } from './acesso';
import { comum } from './comum';
import { pastores } from './pastores';
import { landing } from './landing';
import { institucional } from './institucional';
import { navegacao } from './navegacao';

/**
 * Todas as áreas do dicionário. Para criar uma área nova: um arquivo aqui ao lado
 * (veja o LEIAME.md) e uma linha neste objeto.
 */
export const DICIONARIOS = {
  acesso,
  comum,
  pastores,
  landing,
  institucional,
  navegacao,
};

type Areas = typeof DICIONARIOS;
/** Toda chave válida de `t()`: "area.chave". */
export type Chave = {
  [A in keyof Areas & string]: `${A}.${keyof Areas[A]['pt'] & string}`;
}[keyof Areas & string];
