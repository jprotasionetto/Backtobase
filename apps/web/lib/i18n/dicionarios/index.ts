import { acesso } from './acesso';
import { artes } from './artes';
import { comum } from './comum';
import { conta } from './conta';
import { passagem } from './passagem';
import { progresso } from './progresso';
import { leitura } from './leitura';
import { avulsas } from './avulsas';
import { hoje } from './hoje';
import { biblia } from './biblia';
import { pastores } from './pastores';
import { landing } from './landing';
import { institucional } from './institucional';
import { livros } from './livros';
import { navegacao } from './navegacao';

/**
 * Todas as áreas do dicionário. Para criar uma área nova: um arquivo aqui ao lado
 * (veja o LEIAME.md) e uma linha neste objeto.
 */
export const DICIONARIOS = {
  acesso,
  artes,
  comum,
  conta,
  passagem,
  progresso,
  leitura,
  avulsas,
  hoje,
  biblia,
  pastores,
  landing,
  institucional,
  livros,
  navegacao,
};

type Areas = typeof DICIONARIOS;
/** Toda chave válida de `t()`: "area.chave". */
export type Chave = {
  [A in keyof Areas & string]: `${A}.${keyof Areas[A]['pt'] & string}`;
}[keyof Areas & string];
