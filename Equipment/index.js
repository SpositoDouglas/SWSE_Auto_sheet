/*
 * ALL_EQUIPMENT — catálogo de equipamento geral do SWSE (Tabela 8-8).
 * Armas e armaduras têm tabelas próprias no livro e ficam fora deste catálogo.
 *
 * Campos:
 *   name     : nome do item em português (como na Tabela 8-8)
 *   cost     : preço em créditos
 *   weight   : peso em kg
 *   category : grupo da Tabela 8-8 (usado no <optgroup> do dropdown)
 */
export const ALL_EQUIPMENT = [
  // Dispositivos de Comunicação
  { name: 'Comunicador de Curto Alcance',            cost: 25,    weight: 0.1, category: 'Comunicação' },
  { name: 'Comunicador de Longo Alcance',            cost: 250,   weight: 1,   category: 'Comunicação' },
  { name: 'Misturador de Frequências Portátil',      cost: 400,   weight: 0.5, category: 'Comunicação' },
  { name: 'Caixa de Voz',                            cost: 200,   weight: 0.1, category: 'Comunicação' },
  // Computadores e Dispositivos de Armazenamento
  { name: 'Cilindro de Código',                      cost: 500,   weight: 0.1, category: 'Computadores' },
  { name: 'Chip de Crédito',                         cost: 100,   weight: 0.1, category: 'Computadores' },
  { name: 'Cartões de Dados em Branco (10)',         cost: 10,    weight: 0.1, category: 'Computadores' },
  { name: 'Datapad',                                 cost: 1000,  weight: 0.5, category: 'Computadores' },
  { name: 'Holoprojetor Pessoal',                    cost: 1000,  weight: 0.5, category: 'Computadores' },
  { name: 'Computador Portátil',                     cost: 5000,  weight: 2,   category: 'Computadores' },
  // Dispositivos de Detecção e Vigilância
  { name: 'Eletrobinóculos',                         cost: 1000,  weight: 1,   category: 'Detecção e Vigilância' },
  { name: 'Lanterna',                                cost: 10,    weight: 1,   category: 'Detecção e Vigilância' },
  { name: 'Lanterna de Fusão',                       cost: 25,    weight: 2,   category: 'Detecção e Vigilância' },
  { name: 'Audiogravador',                           cost: 25,    weight: 0.1, category: 'Detecção e Vigilância' },
  { name: 'Videogravador',                           cost: 50,    weight: 0.1, category: 'Detecção e Vigilância' },
  { name: 'Hologravador',                            cost: 100,   weight: 0.1, category: 'Detecção e Vigilância' },
  { name: 'Conjunto de Sensores',                    cost: 1500,  weight: 9,   category: 'Detecção e Vigilância' },
  // Suporte de Vida
  { name: 'Respirador Aquata',                       cost: 350,   weight: 0.2, category: 'Suporte de Vida' },
  { name: 'Máscara de Respirar',                     cost: 200,   weight: 2,   category: 'Suporte de Vida' },
  { name: 'Canastrel / Filtro Atmosférico',          cost: 25,    weight: 1,   category: 'Suporte de Vida' },
  { name: 'Traje de Piloto',                         cost: 1000,  weight: 3,   category: 'Suporte de Vida' },
  { name: 'Traje Espacial',                          cost: 2000,  weight: 15,  category: 'Suporte de Vida' },
  // Equipamento Médico
  { name: 'Medpac',                                  cost: 100,   weight: 1,   category: 'Médico' },
  { name: 'Bacta (1 litro)',                         cost: 100,   weight: 2,   category: 'Médico' },
  { name: 'Estojo Médico',                           cost: 600,   weight: 20,  category: 'Médico' },
  { name: 'Estojo Cirúrgico',                        cost: 1000,  weight: 10,  category: 'Médico' },
  { name: 'Prótese Cibernética',                     cost: 1500,  weight: 0,   category: 'Médico' },
  // Equipamento de Sobrevivência
  { name: 'Pacote de Ração',                         cost: 5,     weight: 0.1, category: 'Sobrevivência' },
  { name: 'Dispersor de Cabo Líquido (15 m)',        cost: 10,    weight: 0.2, category: 'Sobrevivência' },
  { name: 'Corda Sintética (45 m)',                  cost: 20,    weight: 2.5, category: 'Sobrevivência' },
  { name: 'Corrente (3 m)',                          cost: 25,    weight: 2.5, category: 'Sobrevivência' },
  { name: 'Propulsor Pessoal',                       cost: 300,   weight: 30,  category: 'Sobrevivência' },
  { name: 'Kit de Campo',                            cost: 1000,  weight: 10,  category: 'Sobrevivência' },
  // Ferramentas
  { name: 'Fita de Malha',                           cost: 5,     weight: 0.5, category: 'Ferramentas' },
  { name: 'Carga de Energia',                        cost: 25,    weight: 0.1, category: 'Ferramentas' },
  { name: 'Algemas',                                 cost: 50,    weight: 0.5, category: 'Ferramentas' },
  { name: 'Extintor de Incêndio',                    cost: 50,    weight: 3,   category: 'Ferramentas' },
  { name: 'Carregador de Energia',                   cost: 100,   weight: 1,   category: 'Ferramentas' },
  { name: 'Kit de Ferramentas',                      cost: 250,   weight: 1,   category: 'Ferramentas' },
  { name: 'Cinto de Utilidades',                     cost: 500,   weight: 4,   category: 'Ferramentas' },
  { name: 'Kit de Segurança',                        cost: 750,   weight: 1,   category: 'Ferramentas' },
  { name: 'Gerador de Energia',                      cost: 750,   weight: 15,  category: 'Ferramentas' },
  // Acessórios para Armas e Armaduras
  { name: 'Coldre de Cintura',                       cost: 25,    weight: 0.5, category: 'Acessórios' },
  { name: 'Coldre Oculto',                           cost: 50,    weight: 0.2, category: 'Acessórios' },
  { name: 'Bandoleira',                              cost: 100,   weight: 2,   category: 'Acessórios' },
  { name: 'Mira Telescópica (Padrão)',               cost: 100,   weight: 0.2, category: 'Acessórios' },
  { name: 'Mira Telescópica (Visão na Penumbra)',    cost: 1000,  weight: 1.2, category: 'Acessórios' },
  { name: 'Conjunto para Capacete',                  cost: 4000,  weight: 1,   category: 'Acessórios' },
];
