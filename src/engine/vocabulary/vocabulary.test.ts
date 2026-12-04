import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ATRIBUTOS_NEBLINA,
  CATALOGO_VOCABULARIO,
  CATEGORIAS_POOL_PLANTILLAS,
  CONFIGURACION_POR_DEFECTO,
  CONTRATO_EXTENSION_11_3,
  EFECTOS_RESERVADOS,
  EFECTOS_VOCABULARIO,
  EJEMPLOS_EXTENSION_11_1,
  ESTADO_EDITOR_INICIAL,
  EVENTOS_RESERVADOS,
  EVENTOS_VOCABULARIO,
  FORMAS_AREA,
  FUENTES_NEBLINA,
  HOOKS_MODIFICADOR,
  PAQUETE_RUEDA,
  PILARES_CONCEPTUALES,
  POOL_PLANTILLAS,
  SELECTOR_VISUAL_POR_DEFECTO,
  ZONAS_REGLA,
  calcularAdyacentes,
  calcularArea,
  calcularAreaSpray,
  calcularBorde,
  calcularCasillasJugables,
  calcularDiagonales,
  calcularEspejo,
  compilarArtefactoEditor,
  compilarSelectorVisual,
  describirSelectorEnEspanol,
  explicarAccionEnEspanol,
  explicarAuraEnEspanol,
  explicarExpresionDSLEnEspanol,
  explicarModificadorEnEspanol,
  explicarReglaEnEspanol,
  explicarSelectorDSLEnEspanol,
  exportarDocumentoHTMLAutocontenido,
  exportarModuloJSSinDependencias,
  exportarPaqueteJSON,
  importarPaqueteJSON,
  parsearExpresion,
  parsearSelector,
  validarConfiguracion,
  validarPaquete,
  validarSintaxisModifica,
  type AccionActiva,
  type ModificadorResolucion,
  type PaqueteDatos,
  type Regla,
  type ReglaAura,
} from './index';

test('completitud del vocabulario según Cap. 6, 6.7 y extensiones', () => {
  assert.equal(EVENTOS_VOCABULARIO.length, 16);
  assert.equal(EVENTOS_RESERVADOS.size, 0);
  assert.equal(EFECTOS_VOCABULARIO.length, 47);
  assert.equal(EFECTOS_RESERVADOS.size, 0);
  assert.equal(ZONAS_REGLA.length, 4);
  assert.equal(HOOKS_MODIFICADOR.length, 9);
  assert.equal(FORMAS_AREA.length, 5);
  assert.equal(FUENTES_NEBLINA.length, 3);
  assert.equal(ATRIBUTOS_NEBLINA.length, 5);
  assert.equal(CONTRATO_EXTENSION_11_3.length, 9);
  assert.ok(CATALOGO_VOCABULARIO.length >= 50);
});

test('paquete normativo rueda y configuración por defecto pasan validación 11.4 sin errores', () => {
  const resultado = validarPaquete(PAQUETE_RUEDA, CONFIGURACION_POR_DEFECTO);
  assert.equal(resultado.valido, true, JSON.stringify(resultado.diagnosticos));
  assert.equal(resultado.diagnosticos.length, 0);

  // 9 recetas derivadas normativas en la rueda (3 secundarias + 6 terciarias)
  assert.equal(resultado.recetasDerivadas.length, 9);
  const bermellon = resultado.recetasDerivadas.find(
    (r) => r.resultado === 'bermellon'
  );
  assert.ok(bermellon);
  assert.deepEqual([...bermellon.ingredientes].sort(), ['naranja', 'rojo']);
  assert.equal(bermellon.coste, 3);
});

test('ejemplos de extensibilidad 11.1 (Ceniza, Carmesí, Herrero, Banco, Faro, Cantera, Ignífugo) validan limpiamente', () => {
  const paqueteExtendido: PaqueteDatos = {
    ...PAQUETE_RUEDA,
    ositos: [...PAQUETE_RUEDA.ositos, ...EJEMPLOS_EXTENSION_11_1.ositos],
    modificadores: [
      ...(PAQUETE_RUEDA.modificadores ?? []),
      ...EJEMPLOS_EXTENSION_11_1.modificadores,
    ],
  };

  const resultado = validarPaquete(paqueteExtendido, CONFIGURACION_POR_DEFECTO);
  assert.equal(resultado.valido, true, JSON.stringify(resultado.diagnosticos));

  // Ceniza (1·1·1) habilita automáticamente Naranja+Azul, Verde+Rojo y Violeta+Amarillo
  const recetasCeniza = resultado.recetasDerivadas.filter(
    (r) => r.resultado === 'ceniza'
  );
  assert.equal(recetasCeniza.length, 3);
});

test('parser de selectores cubre 5.6, 6.3, 6.7, 11.1 y extensiones (almacen, spray, conteo dinámico)', () => {
  const selectores = [
    'elegido(propio, tablero(rival))',
    'elegido(propio, tablero(rival), 1)',
    'elegido(propio, ocupadas(tablero(propio)), 1)',
    '$objetivo',
    '$consumido',
    'aleatorio(2, ocupadas(diagonales(self)))',
    'aleatorio(turno.cristales_generados, tablero(rival))',
    'aleatorio(self.espiritu, ocupadas(tablero(propio)))',
    'ocupadas(adyacentes(self))',
    'ocupadas(elegido(propio, tablero(rival), 1))',
    'ocupadas(area)',
    'area(casilla_impactada, cuadro_sin_esquinas, 2, false)',
    'spray(elegido(propio, tablero(rival)), min(self.dano, 9))',
    'almacen(propio)',
    'elegido(propio, almacen(propio), 1)',
    'con_etiqueta(ocupadas(tablero(propio)), inflamable)',
    'de_tipo(ocupadas(tablero(propio)), rojo)',
    'despejadas(tablero(rival))',
    'nubladas(tablero(rival))',
    'union(adyacentes(self), diagonales(self))',
    'interseccion(tablero(propio), vacias(tablero(propio)))',
    'menos(tablero(propio), ocupadas(tablero(propio)))',
  ];

  for (const s of selectores) {
    const res = parsearSelector(s);
    assert.equal(res.ok, true, `Falló selector "${s}": ${res.ok ? '' : res.error}`);
  }

  assert.equal(parsearSelector('selector_inventado(self)').ok, false);
  assert.equal(parsearSelector('tablero(nadie)').ok, false);
  assert.equal(parsearSelector('area(self, hexagono, 1, false)').ok, false);
});

test('parser de expresiones cubre condiciones, aritmética y atributos incluyendo nuevas variables y potencia()', () => {
  const expresiones = [
    "objetivo.tiene('inflamable')",
    'impacto.explosivo',
    'objetivo.blindaje > 0 y origen en config.blindaje.absorbe',
    'min(radio_base + (fuentes - 1) * incremento_por_fuente, radio_max)',
    'self.blindaje < 2',
    'self.dano == self.vida',
    'self.vida >= 5 y self.dano == 3',
    'self.espiritu + 1',
    'casilla.espiritu >= 1',
    'espiritu_total(propio) > 0',
    'turno.cristales_generados',
    'turno.acciones_restantes',
    'almacen.espacio > 0',
    '$consumido.vida + $consumido.blindaje',
    'potencia(2, self.compras_accion)',
    'self.compras(accion) >= 1',
    'contar(ocupadas(adyacentes(self)))',
    'self.contador(cargas) >= 3',
    'origen == explosion',
    'no self.es_rey y turno.numero >= 5',
    'jugador.recurso(cristal) >= 2 o azar(0.5)',
    'suma(1, producto(2, 3))',
  ];

  for (const e of expresiones) {
    const res = parsearExpresion(e);
    assert.equal(res.ok, true, `Falló expresión "${e}": ${res.ok ? '' : res.error}`);
  }

  assert.equal(parsearExpresion('self.inventado()').ok, false);
  assert.equal(parsearExpresion('').ok, false);
});

test('geometría de áreas cumple la tabla exacta de 6.3, casos T3/T4/T8 y patrón spray 3x3', () => {
  const tablero7x7 = { ancho: 7, alto: 7, mascara: null };
  // Tabla 6.3 con centro (antes de recortar, usando D4 en tablero 7x7)
  assert.equal(calcularArea('D4', 'cruz', 1, true, tablero7x7).length, 5);
  assert.equal(calcularArea('D4', 'cruz', 2, true, tablero7x7).length, 13);
  assert.equal(calcularArea('D4', 'cuadro', 1, true, tablero7x7).length, 9);
  assert.equal(calcularArea('D4', 'cuadro', 2, true, tablero7x7).length, 25);
  assert.equal(
    calcularArea('D4', 'cuadro_sin_esquinas', 1, true, tablero7x7).length,
    5
  );
  assert.equal(
    calcularArea('D4', 'cuadro_sin_esquinas', 2, true, tablero7x7).length,
    21
  );

  // Área spray 3x3 centrada en D4 -> exactamente 9 casillas disponibles
  const sprayCentro = calcularAreaSpray('D4', tablero7x7);
  assert.equal(sprayCentro.length, 9);
  assert.ok(sprayCentro.includes('D4'));
  assert.ok(sprayCentro.includes('C3'));
  assert.ok(sprayCentro.includes('E5'));

  // Área spray en esquina A1 -> recortada a 4 casillas jugables
  assert.deepEqual(calcularAreaSpray('A1', tablero7x7), ['A1', 'B1', 'A2', 'B2']);

  // T3: explosión radio 1 en C3 (6x6) -> C2, B3, D3, C4
  const tablero6x6 = { ancho: 6, alto: 6, mascara: null };
  assert.deepEqual(
    calcularArea('C3', 'cuadro_sin_esquinas', 1, false, tablero6x6),
    ['C2', 'B3', 'D3', 'C4']
  );

  // T4: explosión radio 2 en D4 (6x6) -> incluye D3, E5, F4 y excluye esquina F6
  const areaT4 = calcularArea('D4', 'cuadro_sin_esquinas', 2, false, tablero6x6);
  assert.ok(areaT4.includes('D3'));
  assert.ok(areaT4.includes('E5'));
  assert.ok(areaT4.includes('F4'));
  assert.ok(!areaT4.includes('F6'));
  assert.ok(!areaT4.includes('D4'));

  // T8: Tablero 5x5 con máscara sin esquinas
  const mascaraT8 = {
    ancho: 5,
    alto: 5,
    mascara: ['.###.', '#####', '#####', '#####', '.###.'],
  };
  assert.equal(calcularCasillasJugables(mascaraT8).length, 21);
  assert.deepEqual(calcularAdyacentes('B1', mascaraT8), ['C1', 'B2']);
  assert.deepEqual(calcularDiagonales('C3', mascaraT8), [
    'B2',
    'D2',
    'B4',
    'D4',
  ]);
  // Spray en B1 sobre máscara T8 excluye hueco A1
  assert.ok(!calcularAreaSpray('B1', mascaraT8).includes('A1'));
});

test('los 24 nuevos conceptos pueden expresarse y validarse sin errores bajo el contrato 11.4', () => {
  const paqueteNuevos: PaqueteDatos = {
    ...PAQUETE_RUEDA,
    ositos: [
      ...PAQUETE_RUEDA.ositos,
      {
        id: 'mercader_acciones',
        composicion: [0, 3, 0],
        vida: 3,
        reglas: [
          // 1. Al inicio del turno genera un cristal
          {
            evento: 'INICIO_TURNO',
            efectos: [{ tipo: 'GENERAR', recurso: 'cristal', cantidad: 1 }],
          },
          // 13. Al lanzar un osito, gana X de blindaje/vida/daño/cristal
          {
            evento: 'AL_LANZAR',
            sujeto: 'propio',
            efectos: [
              {
                tipo: 'MODIFICAR_ATRIBUTO',
                objetivo: 'self',
                atributo: 'dano',
                cantidad: 1,
                modo: 'sumar',
              },
            ],
          },
        ],
        acciones: [
          // 2. Comprar 1 acción por osito, precio x*2 que se duplica por cada compra
          {
            id: 'COMPRAR_ACCION',
            objetivo: 'self',
            consume_accion: false,
            limite: { por: 'turno', max: 1 },
            costes: [
              {
                tipo: 'GASTAR',
                recurso: 'cristal',
                cantidad: '1 * potencia(2, self.compras_accion)',
                escalado: { factor: 2, por: 'osito', reinicio: 'turno' },
              },
            ],
            efectos: [{ tipo: 'ACCION_EXTRA', cantidad: 1 }],
          },
        ],
      },
      {
        id: 'chaman_espiritu',
        composicion: [0, 2, 2],
        vida: 3,
        dano: 'self.vida', // 15. Su daño es igual a su vida
        reglas: [
          // 3. Consume x+1 cristal cada turno y da 1 nivel de espíritu en adyacentes
          {
            evento: 'INICIO_TURNO',
            costes: [
              { tipo: 'GASTAR', recurso: 'cristal', cantidad: 'self.espiritu + 1' },
            ],
            efectos: [
              {
                tipo: 'MODIFICAR_ESPIRITU',
                casilla: 'adyacentes(self)',
                delta: 1,
              },
            ],
          },
          // 5. Al final del turno, da 1 blindaje por nivel de espíritu a adyacente aleatorio
          {
            evento: 'FIN_TURNO',
            efectos: [
              {
                tipo: 'AÑADIR_BLINDAJE',
                objetivo: 'aleatorio(1, ocupadas(adyacentes(self)))',
                cantidad: 'self.espiritu',
              },
            ],
          },
          // 6. Da 1 blindaje por acción actual a adyacente aleatorio y las gasta
          {
            evento: 'FIN_TURNO',
            opcional: true,
            efectos: [
              {
                tipo: 'AÑADIR_BLINDAJE',
                objetivo: 'aleatorio(1, ocupadas(adyacentes(self)))',
                cantidad: 'turno.acciones_restantes',
              },
              { tipo: 'GASTAR_ACCIONES', cantidad: 'todas' },
            ],
          },
        ],
        acciones: [
          // 4. Se lanza y causa 1 daño en n casillas aleatorias (cristales del turno)
          {
            id: 'LANZAR_CRISTALES',
            objetivo: 'aleatorio(turno.cristales_generados, tablero(rival))',
            costes: [{ tipo: 'DESTRUIRSE', causa: 'lanzamiento' }],
            efectos: [
              {
                tipo: 'DAÑAR',
                objetivo: '$objetivo',
                cantidad: 1,
                origen: 'impacto',
              },
            ],
          },
          // 8, 9 y 10. Se lanza y ataca directo / spray 3x3 máx 9 / aleatorio
          {
            id: 'LANZAR_SPRAY',
            objetivo: 'elegido(propio, tablero(rival))',
            costes: [{ tipo: 'DESTRUIRSE', causa: 'lanzamiento' }],
            efectos: [
              {
                tipo: 'ATACAR',
                origen: 'self',
                casilla: 'spray($objetivo, min(self.dano, 9))',
                modo: 'spray',
                dano: 1,
                max_casillas: 9,
              },
            ],
          },
          {
            id: 'LANZAR_AZAR',
            objetivo: 'aleatorio(1, tablero(rival))',
            costes: [{ tipo: 'DESTRUIRSE', causa: 'lanzamiento' }],
            efectos: [
              {
                tipo: 'ATACAR',
                origen: 'self',
                casilla: '$objetivo',
                modo: 'aleatorio',
              },
            ],
          },
        ],
      },
      {
        id: 'guardian_almacen_venganza',
        composicion: [3, 1, 1],
        vida: 4,
        dano: 2,
        reglas: [
          // 7. Guarda un osito en el almacén (3 slots, colocar hasta acción, sin Rey)
          {
            evento: 'AL_COLOCAR',
            condicion: 'almacen.espacio > 0',
            efectos: [
              {
                tipo: 'ALMACENAR',
                objetivo: 'elegido(propio, ocupadas(adyacentes(self)), 1)',
                colocar_hasta: 'hasta_accion',
              },
            ],
          },
          // 11 y 16. Devorar adyacente y drenar atributo
          {
            evento: 'INICIO_TURNO',
            opcional: true,
            efectos: [
              {
                tipo: 'DEVORAR',
                objetivo: 'elegido(propio, ocupadas(adyacentes(self)), 1)',
                absorber: ['vida', 'dano', 'blindaje'],
              },
              {
                tipo: 'DRENAR_ATRIBUTO',
                origen: 'elegido(propio, ocupadas(adyacentes(self)), 1)',
                destino: 'self',
                atributo_origen: 'vida',
                atributo_destino: 'dano',
                cantidad: 1,
              },
            ],
          },
          // 12. Si destruyen osito en tablero, +1 daño este turno (o próximo si fuera)
          {
            evento: 'AL_DESTRUIRSE',
            sujeto: 'propio',
            zona: 'cualquiera',
            efectos: [
              {
                tipo: 'MODIFICAR_ATRIBUTO',
                objetivo: 'self',
                atributo: 'dano',
                cantidad: 1,
                modo: 'sumar',
                duracion: { unidad: 'este_turno_o_siguiente', cantidad: 1 },
              },
            ],
          },
          // 14 y 17. Al inicio del turno cura adyacentes y lanza un osito
          {
            evento: 'INICIO_TURNO',
            efectos: [
              {
                tipo: 'CURAR',
                objetivo: 'aleatorio(2, ocupadas(adyacentes(self)))',
                cantidad: 1,
              },
              {
                tipo: 'LANZAR_OSITO',
                osito: 'aleatorio(1, ocupadas(adyacentes(self)))',
                casilla: 'aleatorio(1, tablero(rival))',
              },
            ],
          },
          // 18. Al alcanzar o tener exactamente X vida o daño
          {
            evento: 'AL_ALCANZAR_UMBRAL',
            condicion: 'self.dano == 5',
            efectos: [{ tipo: 'GENERAR', recurso: 'cristal', cantidad: 2 }],
          },
        ],
      },
      {
        id: 'espejismo_neblina_condena',
        composicion: [1, 1, 3],
        vida: 3,
        reglas: [
          // 19, 20 y 21. Absorber neblina alrededor, colocar neblina alrededor, quitar neblina rival
          {
            evento: 'INICIO_TURNO',
            efectos: [
              {
                tipo: 'ABSORBER_NEBLINA',
                objetivo: 'nubladas(adyacentes(self))',
                cantidad: 1,
                recurso_otorgado: 'cristal',
              },
              {
                tipo: 'NUBLAR',
                objetivo: 'adyacentes(self)',
                cantidad: 1,
              },
              {
                tipo: 'DESPEJAR',
                objetivo: 'aleatorio(1, nubladas(tablero(rival)))',
                duracion: 2,
                fuente: 'revelar',
              },
            ],
          },
          // 22. Crear ilusión con suplantación, duración y efecto al disiparse
          {
            evento: 'AL_COLOCAR',
            efectos: [
              {
                tipo: 'CREAR_ILUSION',
                casilla: 'elegido(propio, ocupadas(tablero(propio)), 1)',
                osito_aparente: 'rojo',
                duracion: { unidad: 'turnos_globales', cantidad: 2 },
                suplantar_real: true,
                disipar_al_golpe: true,
                al_disiparse: [{ tipo: 'GENERAR', recurso: 'cristal', cantidad: 1 }],
              },
            ],
          },
          // 23 y 24. Condenar casilla enemiga y robar color si hay osito
          {
            evento: 'FIN_TURNO',
            efectos: [
              {
                tipo: 'CONDENAR_CASILLA',
                casilla: 'elegido(propio, tablero(rival), 1)',
                dano: 3,
                modo_condena: 'ambas',
                impedir_si_menor: true,
                destruir_si_presente: true,
              },
              {
                tipo: 'ROBAR_COLOR',
                objetivo: 'elegido(propio, tablero(rival), 1)',
                color: 'aleatorio',
                otorgar_a: 'self',
                solo_si_ocupada: true,
              },
            ],
          },
        ],
      },
    ],
  };

  const configActiva = {
    ...CONFIGURACION_POR_DEFECTO,
    almacen: {
      activo: true,
      capacidad: 3,
      permite_rey: false,
      limite_despliegue: 'hasta_accion' as const,
    },
    espiritu: { activo: true, max_por_casilla: 9 },
  };

  const res = validarPaquete(paqueteNuevos, configActiva);
  assert.equal(res.valido, true, JSON.stringify(res.diagnosticos));
  assert.equal(res.diagnosticos.length, 0);
});

test('validación 11.4 rechaza errores de esquema, referencias, composiciones, bucles, config y nuevas reglas', () => {
  // 1. Evento desconocido y referencia inexistente
  const invalidoEvento: PaqueteDatos = {
    ...PAQUETE_RUEDA,
    ositos: [
      ...PAQUETE_RUEDA.ositos,
      {
        id: 'roto',
        composicion: [3, 0, 0],
        vida: 1,
        usa: ['modulo_inexistente'],
        reglas: [
          {
            evento: 'EVENTO_FALSO' as never,
            efectos: [{ tipo: 'GENERAR', recurso: 'cristal', cantidad: 1 }],
          },
        ],
      },
    ],
  };
  const r1 = validarPaquete(invalidoEvento, CONFIGURACION_POR_DEFECTO);
  assert.equal(r1.valido, false);
  assert.ok(r1.diagnosticos.some((d) => d.codigo === 'EVENTO_DESCONOCIDO'));
  assert.ok(
    r1.diagnosticos.some((d) => d.codigo === 'REFERENCIA_MODULO_INEXISTENTE')
  );

  // 2. Composición duplicada y receta ambigua
  const duplicado: PaqueteDatos = {
    ...PAQUETE_RUEDA,
    ositos: [
      ...PAQUETE_RUEDA.ositos,
      { id: 'naranja_clon', composicion: [1, 1, 0], vida: 2 },
    ],
  };
  const r2 = validarPaquete(duplicado, CONFIGURACION_POR_DEFECTO);
  assert.equal(r2.valido, false);
  assert.ok(r2.diagnosticos.some((d) => d.codigo === 'COMPOSICION_DUPLICADA'));
  assert.ok(r2.diagnosticos.some((d) => d.codigo === 'RECETA_AMBIGUA'));

  // 3. Bucle sin límite (AL_SER_ATACADO -> IMPACTAR / ATACAR sin limite)
  const bucle: PaqueteDatos = {
    ...PAQUETE_RUEDA,
    ositos: [
      ...PAQUETE_RUEDA.ositos,
      {
        id: 'bucle_infinito',
        composicion: [3, 1, 0],
        vida: 2,
        reglas: [
          {
            evento: 'AL_SER_ATACADO',
            efectos: [
              {
                tipo: 'ATACAR',
                origen: 'self',
                casilla: 'elegido(propio, tablero(rival))',
                modo: 'directo',
              },
            ],
          },
        ],
      },
    ],
  };
  const r3 = validarPaquete(bucle, CONFIGURACION_POR_DEFECTO);
  assert.equal(r3.valido, false);
  assert.ok(r3.diagnosticos.some((d) => d.codigo === 'BUCLE_SIN_LIMITE'));

  // 4. Validación específica de ilusiones, spray > 9, condena y robo de color inválidos
  const erroresNuevos: PaqueteDatos = {
    ...PAQUETE_RUEDA,
    ositos: [
      ...PAQUETE_RUEDA.ositos,
      {
        id: 'errores_extension',
        composicion: [4, 0, 0],
        vida: 2,
        reglas: [
          {
            evento: 'INICIO_TURNO',
            efectos: [
              {
                tipo: 'CREAR_ILUSION',
                casilla: 'tablero(propio)',
                osito_aparente: 'fantasma_no_existe',
                duracion: { unidad: 'turnos_globales', cantidad: 1 },
              },
              {
                tipo: 'ATACAR',
                casilla: 'spray(tablero(rival), 9)',
                modo: 'spray',
                max_casillas: 12,
              },
              {
                tipo: 'CONDENAR_CASILLA',
                casilla: 'tablero(rival)',
                dano: 2,
                modo_condena: 'invalido' as never,
              },
              {
                tipo: 'ROBAR_COLOR',
                objetivo: 'tablero(rival)',
                color: 'morado' as never,
              },
            ],
          },
        ],
      },
    ],
  };
  const rNuevos = validarPaquete(erroresNuevos, CONFIGURACION_POR_DEFECTO);
  assert.equal(rNuevos.valido, false);
  assert.ok(
    rNuevos.diagnosticos.some((d) => d.codigo === 'REFERENCIA_OSITO_INEXISTENTE')
  );
  assert.ok(
    rNuevos.diagnosticos.some((d) => d.codigo === 'CONFIG_FUERA_DE_RANGO')
  );
  assert.ok(
    rNuevos.diagnosticos.some((d) => d.codigo === 'EFECTO_INCOMPLETO')
  );

  // 5. Config fuera de rango y Rey ausente con rey.activo = true
  const configMala = {
    ...CONFIGURACION_POR_DEFECTO,
    tablero: { ancho: 2, alto: 30, mascara: null },
    rey: { ...CONFIGURACION_POR_DEFECTO.rey, activo: true, vida: 0 },
  };
  const sinRey: PaqueteDatos = {
    ...PAQUETE_RUEDA,
    ositos: PAQUETE_RUEDA.ositos.filter((o) => !o.rey),
  };
  const r4 = validarPaquete(sinRey, configMala);
  assert.equal(r4.valido, false);
  assert.ok(r4.diagnosticos.some((d) => d.codigo === 'REY_INVALIDO'));
  assert.ok(
    validarConfiguracion(configMala, sinRey).some(
      (d) => d.codigo === 'CONFIG_FUERA_DE_RANGO'
    )
  );
});

test('modelo conceptual y compilador visual de selectores generan DSL parseable y explicaciones claras', () => {
  assert.equal(PILARES_CONCEPTUALES.length, 5);

  const dslDefault = compilarSelectorVisual(SELECTOR_VISUAL_POR_DEFECTO);
  assert.equal(dslDefault, 'ocupadas(adyacentes(self))');
  assert.equal(parsearSelector(dslDefault).ok, true);

  // Caso Verde: aleatorio(2, ocupadas(diagonales(self)))
  const dslVerde = compilarSelectorVisual({
    ...SELECTOR_VISUAL_POR_DEFECTO,
    origenBase: 'diagonales(self)',
    filtroContenido: 'ocupadas',
    seleccion: 'aleatorio',
    seleccionCantidad: 2,
  });
  assert.equal(dslVerde, 'aleatorio(2, ocupadas(diagonales(self)))');
  assert.equal(parsearSelector(dslVerde).ok, true);

  // Caso Magenta: ocupadas(elegido(propio, tablero(rival), 1))
  const dslMagenta = compilarSelectorVisual({
    ...SELECTOR_VISUAL_POR_DEFECTO,
    origenBase: 'tablero(rival)',
    filtroContenido: 'ocupadas',
    seleccion: 'elegido',
    seleccionQuien: 'propio',
    seleccionCantidad: 1,
    ordenFiltroElegido: 'elegir_a_ciegas_y_filtrar',
  });
  assert.equal(dslMagenta, 'ocupadas(elegido(propio, tablero(rival), 1))');
  assert.equal(parsearSelector(dslMagenta).ok, true);
  assert.ok(describirSelectorEnEspanol(SELECTOR_VISUAL_POR_DEFECTO).length > 10);

  // Caso Spray visual
  const dslSpray = compilarSelectorVisual({
    ...SELECTOR_VISUAL_POR_DEFECTO,
    origenBase: 'spray(self)',
    sprayCantidadExpr: 'min(self.dano, 9)',
    filtroContenido: 'ninguno',
    seleccion: 'todos',
  });
  assert.equal(dslSpray, 'spray(tablero(rival), min(self.dano, 9))');
  assert.equal(parsearSelector(dslSpray).ok, true);

  const turquesa = PAQUETE_RUEDA.ositos.find((o) => o.id === 'turquesa')!;
  const textoTurquesa = explicarReglaEnEspanol(turquesa.reglas![0]);
  assert.ok(textoTurquesa.includes('transforma'));
  assert.ok(!textoTurquesa.includes('ocupadas('));
  assert.ok(!textoTurquesa.includes('adyacentes('));

  const magenta = PAQUETE_RUEDA.ositos.find((o) => o.id === 'magenta')!;
  const textoMagenta = explicarReglaEnEspanol(magenta.reglas![0]);
  assert.ok(textoMagenta.includes('a ciegas'));
  assert.ok(!textoMagenta.includes('elegido('));
  assert.ok(!textoMagenta.includes('tablero('));
  assert.ok(!textoMagenta.includes('a el '));

  const bermellon = PAQUETE_RUEDA.ositos.find((o) => o.id === 'bermellon')!;
  const textoBermellon = explicarReglaEnEspanol(bermellon.reglas![0]);
  assert.ok(textoBermellon.includes('límite máximo'));
  assert.ok(textoBermellon.includes('coste obligatorio'));
  assert.ok(!textoBermellon.includes('elegido('));

  const rojo = PAQUETE_RUEDA.ositos.find((o) => o.id === 'rojo')!;
  const textoRojo = explicarAccionEnEspanol(rojo.acciones![0]);
  assert.ok(textoRojo.includes('LANZAR'));
  assert.ok(!textoRojo.includes('$objetivo'));
  assert.ok(!textoRojo.includes('tablero('));

  const herrero = EJEMPLOS_EXTENSION_11_1.ositos.find((o) => o.id === 'herrero')!;
  const textoHerrero = explicarReglaEnEspanol(herrero.reglas![0]);
  assert.ok(textoHerrero.includes('blindaje actual de este osito sea menor que 2'));
  assert.ok(!textoHerrero.includes('self.blindaje'));

  const banco = EJEMPLOS_EXTENSION_11_1.ositos.find((o) => o.id === 'banco')!;
  const textoBanco = explicarReglaEnEspanol(banco.reglas![0]);
  assert.ok(textoBanco.includes('al número total de los ositos'));
  assert.ok(!textoBanco.includes('contar('));
  assert.ok(!textoBanco.includes('a el '));

  const ignifugo = EJEMPLOS_EXTENSION_11_1.modificadores[0];
  const textoIgnifugo = explicarModificadorEnEspanol(ignifugo);
  assert.ok(textoIgnifugo.includes('anulándolo por completo'));
  assert.ok(!textoIgnifugo.includes('dano = 0'));
  assert.ok(!textoIgnifugo.includes('=='));

  const blindaje = PAQUETE_RUEDA.modificadores![0];
  const textoBlindaje = explicarModificadorEnEspanol(blindaje);
  assert.ok(textoBlindaje.includes('hacer que el blindaje del osito objetivo'));
  assert.ok(!textoBlindaje.includes('config.blindaje.absorbe'));

  // Traducción natural de las nuevas piezas sin fugas de DSL
  const accionCompra: AccionActiva = {
    id: 'COMPRAR_ACCION',
    objetivo: 'self',
    consume_accion: false,
    limite: { por: 'turno', max: 1 },
    costes: [
      {
        tipo: 'GASTAR',
        recurso: 'cristal',
        cantidad: '1 * potencia(2, self.compras_accion)',
        escalado: { factor: 2, por: 'osito', reinicio: 'turno' },
      },
    ],
    efectos: [{ tipo: 'ACCION_EXTRA', cantidad: 1 }],
  };
  const txtCompra = explicarAccionEnEspanol(accionCompra);
  assert.ok(txtCompra.includes('sin consumir acciones de turno'));
  assert.ok(txtCompra.includes('multiplicando el precio por 2'));
  assert.ok(!txtCompra.includes('potencia('));
  assert.ok(!txtCompra.includes('self.'));

  const reglaIlusionCondena: Regla = {
    evento: 'AL_DESTRUIRSE',
    sujeto: 'propio',
    zona: 'cualquiera',
    efectos: [
      {
        tipo: 'CREAR_ILUSION',
        casilla: 'elegido(propio, ocupadas(tablero(propio)), 1)',
        osito_aparente: 'rojo',
        duracion: { unidad: 'turnos_globales', cantidad: 2 },
        suplantar_real: true,
        disipar_al_golpe: true,
      },
      {
        tipo: 'CONDENAR_CASILLA',
        casilla: 'elegido(propio, tablero(rival), 1)',
        dano: 3,
        modo_condena: 'ambas',
        impedir_si_menor: true,
      },
    ],
  };
  const txtIlusionCondena = explicarReglaEnEspanol(reglaIlusionCondena);
  assert.ok(txtIlusionCondena.includes('almacén o reserva'));
  assert.ok(txtIlusionCondena.includes('suplantando visualmente'));
  assert.ok(txtIlusionCondena.includes('condena'));
  assert.ok(!txtIlusionCondena.includes('elegido('));
  assert.ok(!txtIlusionCondena.includes('tablero('));

  assert.ok(
    explicarSelectorDSLEnEspanol('ocupadas(area)').includes('área de efecto')
  );
  assert.ok(
    explicarSelectorDSLEnEspanol('spray(tablero(rival), min(self.dano, 9))').includes(
      'patrón spray dentro de un cuadro 3×3'
    )
  );
  assert.ok(
    explicarSelectorDSLEnEspanol('almacen(propio)').includes('almacén del propietario')
  );
  assert.ok(
    explicarExpresionDSLEnEspanol('self.contador(cargas) >= 3').includes(
      'contador «cargas» de este osito sea mayor o igual que 3'
    )
  );
  assert.ok(
    explicarExpresionDSLEnEspanol('turno.cristales_generados').includes(
      'cristales generados hasta ahora en este turno'
    )
  );
});

test('pool de 36 plantillas sin legados pasa validación 11.4 y traducción natural limpia', () => {
  assert.equal(POOL_PLANTILLAS.length, 36);

  const ids = new Set(POOL_PLANTILLAS.map((p) => p.id));
  assert.equal(ids.size, 36, 'Los IDs del pool deben ser únicos');

  const legados = [
    'turquesa',
    'verde',
    'bermellon',
    'chartreuse',
    'magenta',
    'rojo_accion',
    'herrero',
    'banco',
    'ignifugo',
  ];
  for (const legado of legados) {
    assert.equal(ids.has(legado), false, `Plantilla antigua «${legado}» no debe permanecer`);
  }

  for (const cat of CATEGORIAS_POOL_PLANTILLAS) {
    const enCategoria = POOL_PLANTILLAS.filter((p) => p.categoria === cat.id);
    assert.ok(enCategoria.length >= 4, `Categoría ${cat.id} debe tener al menos 4 plantillas`);
  }

  const fugasProhibidas = [
    'elegido(',
    'tablero(',
    'almacen(',
    'spray(',
    'espejo(',
    'borde(',
    'filtrar(',
    'minimo_por(',
    'maximo_por(',
    'ordenar_por(',
    'cruza_umbral(',
    '.estado(',
    'div(',
    'mod(',
    'piso(',
    'techo(',
    '$objetivo',
    '$consumido',
    '$it',
    '$creado',
    '$elegido',
    'potencia(',
  ];
  const regexFugas = [/\bself\.[a-z_]+/i, /\bturno\.[a-z_]+/i, /\bevento\.[a-z_]+/i, /\bcasilla\.[a-z_]+/i];

  for (const plantilla of POOL_PLANTILLAS) {
    const estado = { ...ESTADO_EDITOR_INICIAL, ...plantilla.estado };
    const compilado = compilarArtefactoEditor(estado);

    const paquete: PaqueteDatos = {
      ...PAQUETE_RUEDA,
      ositos: [
        ...PAQUETE_RUEDA.ositos,
        {
          id: `tpl_${plantilla.id}`,
          composicion: [9, 9, 9],
          vida: 4,
          dano: 2,
          reglas:
            estado.modo === 'regla' ? [compilado.artefacto as Regla] : [],
          acciones:
            estado.modo === 'accion' ? [compilado.artefacto as AccionActiva] : [],
          modificadores:
            estado.modo === 'modificador'
              ? [compilado.artefacto as ModificadorResolucion]
              : [],
          auras:
            estado.modo === 'aura' ? [compilado.artefacto as ReglaAura] : [],
        },
      ],
    };

    const validacion = validarPaquete(paquete, CONFIGURACION_POR_DEFECTO);
    assert.equal(
      validacion.valido,
      true,
      `Plantilla ${plantilla.id} inválida: ${JSON.stringify(validacion.diagnosticos)}`
    );

    const texto =
      estado.modo === 'regla'
        ? explicarReglaEnEspanol(compilado.artefacto as Regla)
        : estado.modo === 'accion'
          ? explicarAccionEnEspanol(compilado.artefacto as AccionActiva)
          : estado.modo === 'aura'
            ? explicarAuraEnEspanol(compilado.artefacto as ReglaAura)
            : explicarModificadorEnEspanol(compilado.artefacto as ModificadorResolucion);

    assert.ok(texto.trim().length > 20, `Explicación demasiado corta para ${plantilla.id}`);
    for (const fuga of fugasProhibidas) {
      assert.equal(
        texto.includes(fuga),
        false,
        `Fuga de DSL «${fuga}» detectada en ${plantilla.id}: ${texto}`
      );
    }
    for (const rx of regexFugas) {
      assert.equal(
        rx.test(texto),
        false,
        `Fuga de DSL «${rx.source}» detectada en ${plantilla.id}: ${texto}`
      );
    }
  }
});

test('selectores numéricos/ordenados y expresiones div/mod/piso/techo parsean y traducen limpio', () => {
  const sFiltro = parsearSelector('filtrar(ocupadas(tablero(rival)), blindaje, >=, 2)');
  assert.equal(sFiltro.ok, true);
  assert.equal(sFiltro.ok && sFiltro.ast.tipo, 'filtrar');

  const sMin = parsearSelector('minimo_por(ocupadas(adyacentes(self)), vida, 1)');
  assert.equal(sMin.ok, true);
  assert.equal(sMin.ok && sMin.ast.tipo, 'minimo_por');

  const sMax = parsearSelector('maximo_por(ocupadas(tablero(rival)), blindaje, 2)');
  assert.equal(sMax.ok, true);
  assert.equal(sMax.ok && sMax.ast.tipo, 'maximo_por');

  const sOrd = parsearSelector('ordenar_por(ocupadas(tablero(propio)), dano, desc, 3)');
  assert.equal(sOrd.ok, true);
  assert.equal(sOrd.ok && sOrd.ast.tipo, 'ordenar_por');

  const compilado = compilarSelectorVisual({
    ...SELECTOR_VISUAL_POR_DEFECTO,
    origenBase: 'tablero(rival)',
    filtroContenido: 'ocupadas',
    filtroNumericoActivo: true,
    filtroNumericoAtributo: 'blindaje',
    filtroNumericoOperador: '>=',
    filtroNumericoValor: '1',
    ordenSeleccion: 'maximo_por',
    ordenAtributo: 'blindaje',
    ordenCantidad: '1',
    seleccion: 'todos',
  });
  assert.equal(
    compilado,
    'maximo_por(filtrar(ocupadas(tablero(rival)), blindaje, >=, 1), blindaje, 1)'
  );

  const eDiv = parsearExpresion('div(turno.cristales_generados, 2) + piso(self.vida / 2) + techo(self.dano // 2)');
  assert.equal(eDiv.ok, true);
  const eMod = parsearExpresion('mod(turno.numero, 2) == 0 y (self.dano % 2) == 1');
  assert.equal(eMod.ok, true);
  const eNeg = parsearExpresion('-(self.dano + 1)');
  assert.equal(eNeg.ok, true);

  const txtEsp = explicarExpresionDSLEnEspanol(
    'div(turno.cristales_generados, 2) + mod(turno.numero, 2)',
    false
  );
  assert.ok(txtEsp.includes('cociente entero'));
  assert.ok(txtEsp.includes('resto de dividir'));
  assert.ok(!txtEsp.includes('div('));
  assert.ok(!txtEsp.includes('mod('));
});

test('validador detecta DIVISION_POR_CERO, CONTEXTO_ILEGAL y MODIFICADOR_INVALIDO', () => {
  assert.equal(validarSintaxisModifica('dano = self.vida').ok, true);
  assert.equal(validarSintaxisModifica('absorber(objetivo.blindaje)').ok, true);
  assert.equal(validarSintaxisModifica('dano = ').ok, false);
  assert.equal(validarSintaxisModifica('solo_identificador').ok, false);

  const paqueteInvalido: PaqueteDatos = {
    ...PAQUETE_RUEDA,
    ositos: [
      ...PAQUETE_RUEDA.ositos,
      {
        id: 'osito_errores_semanticos',
        composicion: [4, 4, 4],
        vida: 3,
        reglas: [
          {
            evento: 'INICIO_TURNO',
            condicion: 'evento.desde_almacen == true',
            efectos: [
              {
                tipo: 'DAÑAR',
                objetivo: '$objetivo',
                cantidad: 'div(self.vida, 0)',
                origen: 'efecto',
              },
            ],
          },
        ],
        modificadores: [
          {
            id: 'mod_roto',
            hook: 'dano.aplicar',
            modifica: 'esto_no_es_valido',
          },
        ],
      },
    ],
  };

  const res = validarPaquete(paqueteInvalido, CONFIGURACION_POR_DEFECTO);
  assert.equal(res.valido, false);
  const codigos = new Set(res.diagnosticos.map((d) => d.codigo));
  assert.equal(codigos.has('DIVISION_POR_CERO'), true);
  assert.equal(codigos.has('CONTEXTO_ILEGAL'), true);
  assert.equal(codigos.has('MODIFICADOR_INVALIDO'), true);
});

test('exportador genera JSON, módulo ES sin dependencias y HTML único sin peticiones externas', () => {
  const jsonStr = exportarPaqueteJSON(PAQUETE_RUEDA, CONFIGURACION_POR_DEFECTO);
  const reimportado = importarPaqueteJSON(jsonStr);
  assert.equal(reimportado.paquete.paquete, PAQUETE_RUEDA.paquete);
  assert.equal(reimportado.paquete.ositos.length, PAQUETE_RUEDA.ositos.length);

  const mjsStr = exportarModuloJSSinDependencias(PAQUETE_RUEDA, CONFIGURACION_POR_DEFECTO);
  assert.equal(/\bimport\s+/.test(mjsStr), false, 'El módulo .mjs no debe tener imports externos');
  assert.ok(mjsStr.includes('export const PAQUETE_DATOS'));
  assert.ok(mjsStr.includes('export function derivarRecetasLocal'));

  const htmlStr = exportarDocumentoHTMLAutocontenido(PAQUETE_RUEDA, CONFIGURACION_POR_DEFECTO);
  assert.equal(/https?:\/\//i.test(htmlStr), false, 'El HTML autocontenido no debe tener enlaces externos');
  assert.ok(htmlStr.includes('<!doctype html>'));
  assert.ok(htmlStr.includes(PAQUETE_RUEDA.paquete));
});

test('geometría espejo y borde (incluyendo máscara con huecos) funcionan con precisión', () => {
  const g6x6 = { ancho: 6, alto: 6, mascara: null };
  assert.deepEqual(calcularEspejo(['A1', 'C3', 'F6'], g6x6), ['A1', 'C3', 'F6']);
  const borde6x6 = calcularBorde(g6x6);
  assert.equal(borde6x6.length, 20);
  assert.ok(borde6x6.includes('A1'));
  assert.ok(!borde6x6.includes('C3'));

  const maskT8 = {
    ancho: 5,
    alto: 5,
    mascara: ['.###.', '#####', '#####', '#####', '.###.'],
  };
  const bordeT8 = calcularBorde(maskT8);
  assert.ok(!bordeT8.includes('A1'));
  assert.ok(bordeT8.includes('B1'));
  assert.ok(bordeT8.includes('A2'));
  assert.ok(!bordeT8.includes('B2'));
  assert.ok(!bordeT8.includes('C3'));
});

test('auras, coste.calcular, cruza_umbral, referencias contextuales y efectos activados validan y traducen limpio', () => {
  for (const s of [
    'espejo(adyacentes(self))',
    'borde(tablero(propio))',
    '$it',
    '$creado',
    '$elegido',
  ]) {
    const r = parsearSelector(s);
    assert.equal(r.ok, true, `Selector falló "${s}": ${r.ok ? '' : r.error}`);
  }

  for (const e of [
    'cruza_umbral(vida, 3)',
    "self.estado('potenciado')",
    'casilla.tiene_neblina',
    'casilla.condenada y casilla.condena_dano >= 2',
  ]) {
    const r = parsearExpresion(e);
    assert.equal(r.ok, true, `Expresión falló "${e}": ${r.ok ? '' : r.error}`);
  }

  const validoExtendido: PaqueteDatos = {
    ...PAQUETE_RUEDA,
    ositos: [
      ...PAQUETE_RUEDA.ositos,
      {
        id: 'maestro_extensiones',
        composicion: [4, 1, 1],
        vida: 4,
        dano: 2,
        auras: [
          {
            id: 'aura_fuerza',
            objetivo: 'ocupadas(adyacentes(self))',
            atributo: 'dano',
            cantidad: 1,
          },
        ],
        modificadores: [
          {
            id: 'descuento_cristal',
            hook: 'coste.calcular',
            modifica: 'coste = max(0, coste - 1)',
          },
        ],
        reglas: [
          {
            evento: 'AL_ALCANZAR_UMBRAL',
            condicion: 'cruza_umbral(vida, 3)',
            efectos: [{ tipo: 'AÑADIR_BLINDAJE', objetivo: 'self', cantidad: 2 }],
          },
          {
            evento: 'AL_COLOCAR',
            limite: { por: 'turno', max: 1 },
            efectos: [
              {
                tipo: 'CREAR',
                tipo_osito: 'rojo',
                casilla: 'aleatorio(1, vacias(adyacentes(self)))',
              },
              {
                tipo: 'AÑADIR_BLINDAJE',
                objetivo: '$creado',
                cantidad: 1,
              },
            ],
          },
          {
            evento: 'INICIO_TURNO',
            efectos: [
              {
                tipo: 'PARA_CADA',
                objetivo: 'ocupadas(espejo(adyacentes(self)))',
                efectos: [
                  { tipo: 'EMPUJAR', objetivo: '$it', dir: 'arriba', n: 1 },
                ],
              },
              {
                tipo: 'SALTAR_TURNO',
                jugador: 'rival',
              },
            ],
          },
        ],
      },
    ],
  };

  const resOk = validarPaquete(validoExtendido, CONFIGURACION_POR_DEFECTO);
  assert.equal(resOk.valido, true, JSON.stringify(resOk.diagnosticos));

  const txtAura = explicarAuraEnEspanol(validoExtendido.ositos.at(-1)!.auras![0]);
  assert.ok(txtAura.includes('mientras este osito permanezca vivo'));
  assert.ok(!txtAura.includes('adyacentes('));

  // Rechaza usos ilegales de alcance semántico (cruza_umbral fuera de evento, $it fuera de PARA_CADA, $creado sin CREAR previo)
  const invalidoAlcance: PaqueteDatos = {
    ...PAQUETE_RUEDA,
    ositos: [
      ...PAQUETE_RUEDA.ositos,
      {
        id: 'alcance_ilegal',
        composicion: [4, 2, 0],
        vida: 3,
        reglas: [
          {
            evento: 'INICIO_TURNO',
            condicion: 'cruza_umbral(vida, 3)',
            efectos: [
              { tipo: 'DAÑAR', objetivo: '$it', cantidad: 1, origen: 'efecto' },
              { tipo: 'CURAR', objetivo: '$creado', cantidad: 1 },
            ],
          },
        ],
      },
    ],
  };

  const resBad = validarPaquete(invalidoAlcance, CONFIGURACION_POR_DEFECTO);
  assert.equal(resBad.valido, false);
  const mensajes = resBad.diagnosticos.map((d) => d.mensaje).join(' | ');
  assert.ok(mensajes.includes('AL_ALCANZAR_UMBRAL'));
  assert.ok(mensajes.includes('$it'));
  assert.ok(mensajes.includes('$creado'));
});



