/* ==========================================================================
   TalentoÁgil AI — Datos Iniciales, Plantillas de Puestos y Persistencia
   ========================================================================== */

(function (global) {
  const STORAGE_KEY = "talentoagil_ai_state_v1";
  const DEMO_LEADS_KEY = "talentoagil_ai_leads_v1";
  const GEMINI_KEY_STORAGE = "talentoagil_gemini_key_v1";
  const ACCOUNTS_KEY = "talentoagil_accounts_v1";
  const SESSION_KEY = "talentoagil_session_v1";

  const DEFAULT_ACCOUNT = {
    email: "admin@talentoagil.ai",
    password: "talento2026",
    ownerName: "Carlos Mendoza",
    businessName: "Restaurante & Café El Buen Sabor",
    role: "Dueño / Administrador RR.HH."
  };

  const ROLE_TEMPLATES = {
    mozo: {
      roleKey: "mozo",
      roleLabel: "Mozo / Atención en Salón",
      rubro: "Restaurante",
      situationalQuestion:
        "Imagina que un cliente está molesto porque su plato tardó 25 minutos en hora punta. ¿Cómo actuarías por WhatsApp o en persona?",
      manual: {
        titulo: "Manual de Bienvenida — Mozo / Atención en Salón",
        mision:
          "Brindar una experiencia ágil, cálida y ordenada en mesa, manteniendo la comunicación fluida con cocina y caja.",
        reglas: [
          "Saludar dentro de los primeros 60 segundos desde que el cliente se sienta.",
          "Confirmar alergias o cambios en el pedido antes de enviarlo a cocina.",
          "Si un plato demora más de 15 minutos, avisar proactivamente con cortesía.",
          "Mantener la estación de cubiertos y limpieza siempre abastecida."
        ],
        checklistDia1: [
          "Recorrido por salón, cocina y zona de lavado.",
          "Lectura de carta y platos estrella del día.",
          "Prueba rápida de toma de comanda en tablet/ticket."
        ]
      },
      quizzes: [
        {
          day: 1,
          format: "Texto",
          topic: "Protocolo de bienvenida y carta",
          question:
            "¿En cuántos segundos máximo debes acercarte a saludar a una mesa nueva?",
          options: [
            "Dentro de los primeros 60 segundos",
            "Cuando el cliente levante la mano",
            "Después de 5 minutos"
          ],
          correctIndex: 0
        },
        {
          day: 2,
          format: "Audio",
          topic: "Manejo de demoras y reclamos",
          question:
            "Si cocina avisa un retraso de 12 minutos en un pedido, ¿qué debes hacer primero?",
          options: [
            "Esperar a que el cliente pregunte para no incomodarlo",
            "Avisar de inmediato a la mesa, pedir disculpas y ofrecer agua o cortesía",
            "Culpar al área de cocina frente al comensal"
          ],
          correctIndex: 1
        },
        {
          day: 3,
          format: "Texto",
          topic: "Venta sugerida y combos",
          question:
            "¿Cuál es el mejor momento para ofrecer bebidas o postres adicionales?",
          options: [
            "Al entregar la cuenta final",
            "Al confirmar el plato de fondo y al retirar los platos vacíos",
            "Solo si el cliente lo solicita"
          ],
          correctIndex: 1
        },
        {
          day: 4,
          format: "Texto",
          topic: "Alergias e intolerancias",
          question:
            "Si un cliente indica alergia a mariscos, ¿qué paso es obligatorio?",
          options: [
            "Anotarlo destacado en la comanda y confirmarlo verbalmente en cocina",
            "Sugerirle que pida otro plato sin avisar a cocina",
            "Asumir que la salsa no contiene mariscos"
          ],
          correctIndex: 0
        },
        {
          day: 5,
          format: "Audio",
          topic: "Coordinación en hora punta",
          question:
            "¿Cómo evitas errores al llevar pedidos a varias mesas simultáneas?",
          options: [
            "Memorizar todo sin anotar para ir más rápido",
            "Numerar mesas y revisar el ticket antes de salir de barra",
            "Entregar cualquier plato que esté listo primero"
          ],
          correctIndex: 1
        },
        {
          day: 6,
          format: "Texto",
          topic: "Cierre de cuenta y medios de pago",
          question:
            "Antes de llevar el POS o cuenta a la mesa, ¿qué debes verificar?",
          options: [
            "Que el monto y los ítems coincidan con lo consumido y consultar medio de pago",
            "Llevar la cuenta sin revisar para ahorrar tiempo",
            "Cobrar antes de que terminen su bebida"
          ],
          correctIndex: 0
        },
        {
          day: 7,
          format: "Texto",
          topic: "Orden de cierre de turno",
          question:
            "Al finalizar el turno, ¿qué garantiza un relevo sin fricciones?",
          options: [
            "Dejar mesas limpias, estación repuesta y reportar novedades al encargado",
            "Retirarse apenas salga el último cliente",
            "Dejar el stock para el turno de mañana"
          ],
          correctIndex: 0
        }
      ]
    },

    cajero: {
      roleKey: "cajero",
      roleLabel: "Cajero / Atención en Tienda",
      rubro: "Comercio minorista",
      situationalQuestion:
        "Un cliente quiere devolver un producto sin boleta y hay fila esperando detrás. ¿Cómo manejarías la situación?",
      manual: {
        titulo: "Manual de Bienvenida — Cajero / Atención en Tienda",
        mision:
          "Garantizar cobros exactos, despacho ágil y trato amable para evitar colas y descuadres de caja.",
        reglas: [
          "Contar el fondo de caja al iniciar y al entregar turno frente al supervisor.",
          "Confirmar siempre el monto recibido y el vuelto antes de cerrar el cajón.",
          "Aplicar protocolo de revisión de billetes y validación de transferencias (Yape/Plin/POS).",
          "Si surge un reclamo complejo, llamar al encargado sin detener la fila."
        ],
        checklistDia1: [
          "Entrega de clave de usuario en sistema de caja.",
          "Práctica de apertura, arqueo rápido y cierre de POS.",
          "Revisión de política de cambios y boleta electrónica."
        ]
      },
      quizzes: [
        {
          day: 1,
          format: "Texto",
          topic: "Apertura y fondo de caja",
          question: "¿Qué es obligatorio antes de realizar el primer cobro del día?",
          options: [
            "Verificar y registrar el fondo de caja inicial con el encargado",
            "Empezar a cobrar y contar al final del día",
            "Mezclar el efectivo personal con el de caja"
          ],
          correctIndex: 0
        },
        {
          day: 2,
          format: "Texto",
          topic: "Validación de pagos digitales y POS",
          question: "Cuando un cliente paga por billetera digital o transferencia, ¿qué debes confirmar?",
          options: [
            "La captura en el celular del cliente sin revisar",
            "Que la notificación o abono figure en el celular/panel del comercio",
            "Solo preguntar su nombre"
          ],
          correctIndex: 1
        },
        {
          day: 3,
          format: "Audio",
          topic: "Manejo de filas en hora punta",
          question: "Si se forma una fila de más de 4 personas, ¿cuál es la acción correcta?",
          options: [
            "Apurar los cobros sin emitir comprobante",
            "Mantener la calma, sonreír, avisar a apoyo en piso y priorizar precisión",
            "Cerrar la caja unos minutos"
          ],
          correctIndex: 1
        },
        {
          day: 4,
          format: "Texto",
          topic: "Cambios y devoluciones",
          question: "Si un cliente pide cambio sin comprobante, ¿cómo procedes?",
          options: [
            "Discutir frente a otros clientes",
            "Explicar la política con amabilidad y escalar al encargado para no trabar la fila",
            "Entregar efectivo de la caja directamente"
          ],
          correctIndex: 1
        },
        {
          day: 5,
          format: "Texto",
          topic: "Control de billetes y vuelto",
          question: "¿Cómo evitar confusiones sobre con qué billete pagó el cliente?",
          options: [
            "Dejar el billete a la vista sobre el mostrador hasta entregar el vuelto completo",
            "Guardarlo rápido en el cajón antes de dar vuelto",
            "Pedirle que recuerde él mismo"
          ],
          correctIndex: 0
        },
        {
          day: 6,
          format: "Audio",
          topic: "Venta cruzada en mostrador",
          question: "¿Cómo ofrecer una promoción en caja sin demorar?",
          options: [
            "Leer todo el catálogo",
            "Mencionar una oferta breve de 5 segundos mientras procesa el pago",
            "No ofrecer nada"
          ],
          correctIndex: 1
        },
        {
          day: 7,
          format: "Texto",
          topic: "Arqueo y cierre de turno",
          question: "Si detectas un descuadre de S/ 10 al cierre, ¿qué debes hacer?",
          options: [
            "Reportarlo de inmediato en el acta de cierre para revisar vouchers y movimientos",
            "Completarlo sin avisar",
            "Dejar la caja abierta para el turno siguiente"
          ],
          correctIndex: 0
        }
      ]
    },

    asesor: {
      roleKey: "asesor",
      roleLabel: "Asesor Telefónico / Call Center",
      rubro: "Call center pequeño",
      situationalQuestion:
        "Un cliente llama muy alterado por un cobro duplicado y amenaza con cancelar el servicio. ¿Cómo conducirías la llamada?",
      manual: {
        titulo: "Manual de Bienvenida — Asesor Telefónico",
        mision:
          "Resolver consultas y retener clientes en la primera llamada con empatía, registro claro en CRM y cumplimiento de tiempos.",
        reglas: [
          "Contestar antes del tercer timbre con saludo estándar y nombre.",
          "Escuchar sin interrumpir los primeros 20 segundos si el cliente está molesto.",
          "Validar identidad antes de compartir datos de cuenta.",
          "Tipificar cada llamada en el sistema apenas finalice."
        ],
        checklistDia1: [
          "Configuración de diadema, CRM y guion de saludo.",
          "Escucha de 3 llamadas modelo de resolución.",
          "Simulación de llamada difícil con supervisor."
        ]
      },
      quizzes: [
        {
          day: 1,
          format: "Audio",
          topic: "Saludo y tono de voz",
          question: "¿Qué transmite seguridad en los primeros 5 segundos de llamada?",
          options: [
            "Hablar rápido para atender más llamadas",
            "Saludo claro, tono amable y mencionar tu nombre",
            "Preguntar directamente el número de DNI sin saludar"
          ],
          correctIndex: 1
        },
        {
          day: 2,
          format: "Texto",
          topic: "Escucha activa con cliente molesto",
          question: "Cuando un cliente empieza gritando o reclamando, ¿qué debes hacer?",
          options: [
            "Interrumpirlo para decirle que se calme",
            "Dejarlo expresar el problema, validar su molestia y ofrecer revisión inmediata",
            "Cortar la llamada"
          ],
          correctIndex: 1
        },
        {
          day: 3,
          format: "Texto",
          topic: "Validación de datos",
          question: "¿Por qué validamos 2 datos de seguridad antes de informar saldos?",
          options: [
            "Para proteger los datos personales del titular según normativa",
            "Para alargar la llamada",
            "No es necesario si suena confiable"
          ],
          correctIndex: 0
        },
        {
          day: 4,
          format: "Audio",
          topic: "Uso de silencios y tiempos de espera",
          question: "Si necesitas consultar al área técnica por 45 segundos, ¿qué haces?",
          options: [
            "Dejar el micrófono en silencio sin avisar",
            "Pedir permiso para poner en espera e informar el motivo antes",
            "Colgar y llamar luego"
          ],
          correctIndex: 1
        },
        {
          day: 5,
          format: "Texto",
          topic: "Tipificación en CRM",
          question: "¿Cuándo se debe registrar el resumen del caso en el sistema?",
          options: [
            "Al final de la semana",
            "Inmediatamente al concluir la llamada con motivo y acuerdo",
            "Solo cuando haya reclamos"
          ],
          correctIndex: 1
        },
        {
          day: 6,
          format: "Texto",
          topic: "Resolución en primer contacto",
          question: "¿Qué evita que el cliente vuelva a llamar por el mismo problema?",
          options: [
            "Confirmar que entendió los pasos y darle número de ticket o fecha exacta",
            "Decirle que espere sin dar plazo",
            "Transferirlo a otra área sin contexto"
          ],
          correctIndex: 0
        },
        {
          day: 7,
          format: "Audio",
          topic: "Cierre cordial y encuesta",
          question: "¿Cómo cerrar una atención exitosa?",
          options: [
            "Confirmar si necesita algo más, agradecer y despedirse con el nombre del cliente",
            "Colgar apenas termine de explicar",
            "Pedir que no vuelva a llamar"
          ],
          correctIndex: 0
        }
      ]
    },

    delivery: {
      roleKey: "delivery",
      roleLabel: "Repartidor Delivery / Servicios",
      rubro: "Servicios y Delivery",
      situationalQuestion:
        "Llegas a la dirección indicada y el cliente no contesta el teléfono tras 5 minutos bajo lluvia. ¿Qué haces?",
      manual: {
        titulo: "Manual de Bienvenida — Repartidor Delivery",
        mision:
          "Entregar cada pedido a tiempo, intacto y con trato amable, cumpliendo seguridad vial y confirmación de entrega.",
        reglas: [
          "Verificar el contenido completo y temperatura antes de salir del local.",
          "Usar casco y mochila térmica cerrada durante todo el trayecto.",
          "Confirmar entrega con foto o código sin discutir con el cliente.",
          "Reportar cualquier incidente o retraso en ruta antes de la hora estimada."
        ],
        checklistDia1: [
          "Revisión de mochila térmica y equipo de seguridad.",
          "Prueba de app de rutas y registro de entregas.",
          "Protocolo ante cliente ausente o dirección incorrecta."
        ]
      },
      quizzes: [
        {
          day: 1,
          format: "Texto",
          topic: "Revisión antes de salir",
          question: "¿Qué verificas antes de arrancar con un pedido?",
          options: [
            "Ticket, bebidas selladas y empaque completo",
            "Solo el nombre de la calle",
            "Nada, sale directo de cocina"
          ],
          correctIndex: 0
        },
        {
          day: 2,
          format: "Texto",
          topic: "Seguridad vial",
          question: "Si estás 4 minutos atrasado por tráfico, ¿cuál es la conducta correcta?",
          options: [
            "Pasar luces rojas",
            "Mantener conducción segura y avisar por WhatsApp al local/cliente",
            "Apagar el GPS"
          ],
          correctIndex: 1
        },
        {
          day: 3,
          format: "Audio",
          topic: "Cliente no responde",
          question: "Si llegas y nadie abre ni contesta tras 5 minutos, ¿qué haces?",
          options: [
            "Dejar el pedido en la vereda e irte",
            "Llamar 2 veces, enviar mensaje con foto de puerta y consultar al local",
            "Llevarte el pedido a casa"
          ],
          correctIndex: 1
        },
        {
          day: 4,
          format: "Texto",
          topic: "Manejo de efectivo contraentrega",
          question: "¿Cuánto sencillo debes llevar al iniciar turno?",
          options: [
            "El fondo de cambio asignado por caja para evitar demoras",
            "Nada, el cliente siempre tiene exacto",
            "Solo billetes grandes"
          ],
          correctIndex: 0
        },
        {
          day: 5,
          format: "Texto",
          topic: "Cuidado de carga",
          question: "¿Cómo evitar derrames en bebidas?",
          options: [
            "Separar bebidas en portavasos vertical lejos de platos calientes",
            "Ponerlas acostadas dentro de la bolsa",
            "Llevarlas en la mano"
          ],
          correctIndex: 0
        },
        {
          day: 6,
          format: "Audio",
          topic: "Trato en entrega",
          question: "Si falta una salsa en el pedido sellado, ¿cómo respondes?",
          options: [
            "Culpar al restaurante y retirarte",
            "Pedir disculpas, reportarlo al local en el momento para solución rápida",
            "Ignorar el comentario"
          ],
          correctIndex: 1
        },
        {
          day: 7,
          format: "Texto",
          topic: "Rendición de turno",
          question: "Al volver al cierre, ¿qué se entrega en caja?",
          options: [
            "Efectivo cobrado, vouchers POS y mochila limpia",
            "Solo las llaves",
            "Se rinde a fin de mes"
          ],
          correctIndex: 0
        }
      ]
    },

    limpieza: {
      roleKey: "limpieza",
      roleLabel: "Personal de Limpieza / Mantenimiento",
      rubro: "Servicios de Limpieza",
      situationalQuestion:
        "Notas un derrame de aceite o líquido en un pasadizo con clientes pasando. ¿Qué pasos sigues de inmediato?",
      manual: {
        titulo: "Manual de Bienvenida — Personal de Limpieza",
        mision:
          "Mantener las instalaciones limpias, desinfectadas y seguras para clientes y equipo, usando correctamente los insumos.",
        reglas: [
          "Colocar siempre señalética de piso mojado antes de trapear.",
          "Nunca mezclar lejía con otros químicos como amoniaco o ácido.",
          "Usar guantes y mascarilla al manipular desinfectantes concentrados.",
          "Seguir el checklist de baños, vidrios y áreas comunes por turno."
        ],
        checklistDia1: [
          "Entrega de uniforme, guantes y mapa de zonas.",
          "Inducción de dilución segura de insumos químicos.",
          "Recorrido de puntos críticos (baños, cocina, ingreso)."
        ]
      },
      quizzes: [
        {
          day: 1,
          format: "Texto",
          topic: "Seguridad en pisos húmedos",
          question: "¿Qué debes colocar obligatoriamente antes de trapear un pasadizo?",
          options: [
            "Nada si es rápido",
            "Cono o cartel visible de piso mojado",
            "Avisar solo de palabra"
          ],
          correctIndex: 1
        },
        {
          day: 2,
          format: "Texto",
          topic: "Uso seguro de químicos",
          question: "¿Por qué nunca se debe mezclar lejía con otros productos ácidos?",
          options: [
            "Porque pierde color",
            "Porque libera gases tóxicos peligrosos para la salud",
            "Porque rinde menos"
          ],
          correctIndex: 1
        },
        {
          day: 3,
          format: "Audio",
          topic: "Código de colores en paños",
          question: "¿Para qué se separan paños de baños y paños de mesas/cocina?",
          options: [
            "Por estética",
            "Para evitar contaminación cruzada entre áreas",
            "Solo para contarlos"
          ],
          correctIndex: 1
        },
        {
          day: 4,
          format: "Texto",
          topic: "Manejo de residuos",
          question: "Cuando una bolsa de basura supera 3/4 de capacidad, ¿qué haces?",
          options: [
            "Aplastarla con la mano",
            "Cerrarla, retirarla al acopio y colocar bolsa nueva",
            "Dejarla hasta el día siguiente"
          ],
          correctIndex: 1
        },
        {
          day: 5,
          format: "Texto",
          topic: "Desinfección de baños",
          question: "¿Con qué frecuencia se revisan baños en horario de alta afluencia?",
          options: [
            "Cada hora o según rol de control",
            "Una vez a la semana",
            "Solo si alguien se queja"
          ],
          correctIndex: 0
        },
        {
          day: 6,
          format: "Audio",
          topic: "Cuidado de equipos y stock",
          question: "Si queda poco papel o desinfectante en almacén, ¿cuándo avisas?",
          options: [
            "Cuando se acabe por completo",
            "Con anticipación al encargado antes de terminar el turno",
            "Nunca"
          ],
          correctIndex: 1
        },
        {
          day: 7,
          format: "Texto",
          topic: "Cierre de turno",
          question: "¿Cómo entregas el cuarto de limpieza al finalizar?",
          options: [
            "Trapeadores lavados, envases rotulados y cerrados",
            "Dejar el balde con agua sucia",
            "Guardar trapos húmedos sin enjuagar"
          ],
          correctIndex: 0
        }
      ]
    },

    mecanico: {
      roleKey: "mecanico",
      roleLabel: "Mecánico Automotriz / Taller",
      rubro: "Taller / Mantenimiento",
      situationalQuestion:
        "Al desarmar una unidad descubres una falla grave adicional que no estaba en el presupuesto inicial del cliente. ¿Cómo procedes?",
      manual: {
        titulo: "Manual de Bienvenida — Mecánico de Taller",
        mision:
          "Diagnosticar y reparar vehículos con precisión técnica, orden en herramientas y total transparencia hacia el cliente.",
        reglas: [
          "Usar lentes de seguridad, botas punta de acero y guantes en toda intervención.",
          "Nunca entregar un vehículo sin prueba de ajuste de pernos y frenos.",
          "Tomar foto/evidencia de piezas dañadas antes de solicitar aprobación adicional.",
          "Mantener la bahía de trabajo libre de aceite derramado y herramientas sueltas."
        ],
        checklistDia1: [
          "Asignación de tablero de herramientas y EPP.",
          "Revisión de orden de trabajo y protocolo de diagnóstico.",
          "Ubicación de elevadores, extintores y zona de residuos."
        ]
      },
      quizzes: [
        {
          day: 1,
          format: "Texto",
          topic: "Seguridad con gata y elevador",
          question: "Antes de meterte debajo de un vehículo levantado con gata hidráulica, ¿qué es obligatorio?",
          options: [
            "Confiar solo en la gata",
            "Colocar caballetes de seguridad certificados",
            "Poner una madera"
          ],
          correctIndex: 1
        },
        {
          day: 2,
          format: "Texto",
          topic: "Hallazgos adicionales",
          question: "Si detectas una falla no presupuestada al revisar el vehículo, ¿qué haces?",
          options: [
            "Cambiar la pieza y cobrar al final sin avisar",
            "Documentar con foto y avisar al jefe de taller/cliente antes de intervenir",
            "Ignorarla"
          ],
          correctIndex: 1
        },
        {
          day: 3,
          format: "Audio",
          topic: "Torque y ajuste de ruedas",
          question: "¿Cómo garantizas el ajuste correcto de tuercas de rueda?",
          options: [
            "A ojo con palanca",
            "Ajuste en cruz con torquímetro según especificación",
            "Solo con pistola neumática al máximo"
          ],
          correctIndex: 1
        },
        {
          day: 4,
          format: "Texto",
          topic: "Orden de herramientas",
          question: "¿Qué evita pérdidas de tiempo y accidentes en taller?",
          options: [
            "Limpiar y devolver cada herramienta a su tablero al terminar",
            "Dejarlas sobre el capó",
            "Guardarlas al fin de mes"
          ],
          correctIndex: 0
        },
        {
          day: 5,
          format: "Texto",
          topic: "Manejo de aceites usados",
          question: "¿Dónde se deposita el aceite quemado y filtros?",
          options: [
            "En el desagüe",
            "En el cilindro/contenedor de residuos peligrosos del taller",
            "En la basura común"
          ],
          correctIndex: 1
        },
        {
          day: 6,
          format: "Audio",
          topic: "Control de calidad",
          question: "Antes de entregar un auto reparado en frenos o suspensión, ¿qué procede?",
          options: [
            "Entregar directo",
            "Realizar verificación visual, purga/prueba y checklist de salida",
            "Pedir al cliente que lo pruebe en carretera"
          ],
          correctIndex: 1
        },
        {
          day: 7,
          format: "Texto",
          topic: "Cuidado del vehículo del cliente",
          question: "¿Qué usas antes de subir a mover el vehículo de un cliente?",
          options: [
            "Cobertor de asiento/volante y manos limpias",
            "Subir con guantes con grasa",
            "No es necesario cuidar el interior"
          ],
          correctIndex: 0
        }
      ]
    },

    soldador: {
      roleKey: "soldador",
      roleLabel: "Soldador / Estructuras Metálicas",
      rubro: "Metalmecánica / Taller",
      situationalQuestion:
        "Te piden realizar una soldadura de urgencia cerca de cajas de cartón o solventes. ¿Qué haces antes de encender el equipo?",
      manual: {
        titulo: "Manual de Bienvenida — Soldador",
        mision:
          "Ejecutar uniones estructurales limpias y resistentes cumpliendo estrictamente las normas de seguridad en trabajos en caliente.",
        reglas: [
          "Usar careta fotosensible, mandil de cuero, escarpines y guantes de carnaza.",
          "Retirar todo material inflamable a más de 10 metros o colocar mamparas ignífugas.",
          "Verificar conexión a tierra, estado de cables y ventilación antes de soldar.",
          "Limpiar escoria y verificar penetración/acabado antes de entregar la pieza."
        ],
        checklistDia1: [
          "Revisión de máquina de soldar (SMAW/MIG/TIG) y EPP completo.",
          "Ubicación de extintor PQS y zona de trabajo en caliente.",
          "Lectura de medidas básicas y tolerancias del taller."
        ]
      },
      quizzes: [
        {
          day: 1,
          format: "Texto",
          topic: "Trabajo en caliente y entorno",
          question: "¿Qué haces si hay solventes o cartones cerca del punto de soldadura?",
          options: [
            "Soldar rápido para terminar antes",
            "Retirarlos del área, colocar mampara y tener extintor a la mano",
            "Taparlos con un trapo seco"
          ],
          correctIndex: 1
        },
        {
          day: 2,
          format: "Texto",
          topic: "EPP obligatorio",
          question: "¿Cuál es el equipo mínimo al usar amoladora y soldadora?",
          options: [
            "Solo lentes de sol",
            "Careta/protector facial, guantes de cuero, mandil y protección auditiva",
            "Solo gorra"
          ],
          correctIndex: 1
        },
        {
          day: 3,
          format: "Audio",
          topic: "Preparación de junta",
          question: "¿Por qué se limpia óxido, pintura o grasa antes de soldar?",
          options: [
            "Para evitar porosidad y fallas en la resistencia del cordón",
            "Solo para gastar disco",
            "No afecta en nada"
          ],
          correctIndex: 0
        },
        {
          day: 4,
          format: "Texto",
          topic: "Revisión eléctrica",
          question: "Si notas un cable pelado en el portaelectrodo, ¿qué haces?",
          options: [
            "Seguir soldando con cuidado",
            "Detener el trabajo, avisar y reemplazar/aislar antes de usar",
            "Envolverlo con papel"
          ],
          correctIndex: 1
        },
        {
          day: 5,
          format: "Texto",
          topic: "Control de deformación",
          question: "¿Cómo evitas que una estructura metálica se tuerza por el calor?",
          options: [
            "Puntear primero verificando escuadras y alternar cordones",
            "Soldar todo de un solo lado seguido",
            "Enfriar con balde de agua fría"
          ],
          correctIndex: 0
        },
        {
          day: 6,
          format: "Audio",
          topic: "Ventilación de humos",
          question: "Al soldar acero galvanizado en espacio cerrado, ¿qué medida es clave?",
          options: [
            "Cerrar puertas",
            "Asegurar extracción/ventilación y respirador adecuado",
            "No se requiere nada"
          ],
          correctIndex: 1
        },
        {
          day: 7,
          format: "Texto",
          topic: "Inspección final de cordón",
          question: "Tras retirar la escoria, ¿qué verificas en la soldadura?",
          options: [
            "Continuidad, ausencia de fisuras/poros y medidas según plano",
            "Solo pintar encima rápido",
            "Entregar sin revisar"
          ],
          correctIndex: 0
        }
      ]
    },

    seguridad: {
      roleKey: "seguridad",
      roleLabel: "Agente de Seguridad / Vigilancia",
      rubro: "Servicios de Seguridad",
      situationalQuestion:
        "Una persona sin identificación insiste en ingresar fuera de horario alegando que conoce al dueño. ¿Cómo actúas?",
      manual: {
        titulo: "Manual de Bienvenida — Seguridad / Vigilancia",
        mision:
          "Proteger personas, bienes y accesos con trato firme pero respetuoso, registro exacto de novedades y respuesta rápida.",
        reglas: [
          "Registrar todo ingreso de visitantes y proveedores con documento y hora.",
          "Nunca abandonar el puesto hasta que llegue el relevo confirmado.",
          "Mantener comunicación respetuosa y serena incluso ante personas alteradas.",
          "Reportar cualquier incidente o falla de iluminación/cerradura en el cuaderno de relevo."
        ],
        checklistDia1: [
          "Recorrido de accesos, cámaras, alarmas y llaves.",
          "Revisión de protocolo de emergencias y números clave.",
          "Entrega de cuaderno de ocurrencias y radio/teléfono."
        ]
      },
      quizzes: [
        {
          day: 1,
          format: "Texto",
          topic: "Control de accesos",
          question: "Si alguien sin autorización pide entrar fuera de horario diciendo conocer al dueño, ¿qué haces?",
          options: [
            "Dejarlo pasar por cortesía",
            "Mantener acceso cerrado, pedir identificación y confirmar autorización directa con el dueño",
            "Discutir a gritos"
          ],
          correctIndex: 1
        },
        {
          day: 2,
          format: "Texto",
          topic: "Relevo de turno",
          question: "¿Cuándo puedes retirarte al terminar tu horario?",
          options: [
            "Apenas marque la hora aunque no llegue el relevo",
            "Cuando llegue tu relevo y entregues novedades firmadas",
            "Dejando la puerta abierta"
          ],
          correctIndex: 1
        },
        {
          day: 3,
          format: "Audio",
          topic: "Registro de novedades",
          question: "¿Qué se anota en el cuaderno de ocurrencias?",
          options: [
            "Solo emergencias graves",
            "Ingresos, salidas de mercadería, rondas y cualquier anomalía",
            "Nada si estuvo tranquilo"
          ],
          correctIndex: 1
        },
        {
          day: 4,
          format: "Texto",
          topic: "Rondas preventivas",
          question: "¿Qué revisas durante una ronda nocturna?",
          options: [
            "Cerraduras, luces, perímetro y posibles riesgos de incendio/agua",
            "Solo mirar el celular",
            "Quedarse siempre en la silla"
          ],
          correctIndex: 0
        },
        {
          day: 5,
          format: "Texto",
          topic: "Manejo de conflictos",
          question: "Ante un visitante molesto en puerta, ¿cuál es tu actitud?",
          options: [
            "Tono firme, respetuoso y sin provocaciones",
            "Responder igual de agresivo",
            "Ignorarlo dándole la espalda"
          ],
          correctIndex: 0
        },
        {
          day: 6,
          format: "Audio",
          topic: "Emergencias",
          question: "Ante amago de incendio o robo, ¿qué prioridad sigues?",
          options: [
            "Grabar video primero",
            "Resguardar integridad de personas, activar alarma/bomberos/policía y avisar al dueño",
            "Salir corriendo sin avisar"
          ],
          correctIndex: 1
        },
        {
          day: 7,
          format: "Texto",
          topic: "Confidencialidad",
          question: "¿Puedes compartir horarios de apertura o códigos de alarma a terceros?",
          options: [
            "Nunca, son información estrictamente confidencial",
            "Sí, con vecinos",
            "Solo por redes sociales"
          ],
          correctIndex: 0
        }
      ]
    },

    almacen: {
      roleKey: "almacen",
      roleLabel: "Auxiliar de Almacén / Logística",
      rubro: "Almacén y Distribución",
      situationalQuestion:
        "Recibes un pedido de proveedor al que le faltan 3 cajas según la guía, pero el chofer dice que tiene prisa. ¿Qué haces?",
      manual: {
        titulo: "Manual de Bienvenida — Auxiliar de Almacén",
        mision:
          "Asegurar recepción exacta, almacenamiento ordenado (PEPS) y despacho sin errores ni mermas.",
        reglas: [
          "Contar y revisar estado físico de mercadería antes de firmar conformidad.",
          "Aplicar rotación PEPS (Primero en Entrar, Primero en Salir).",
          "No apilar cajas por encima del límite indicado ni obstruir pasillos.",
          "Registrar ingresos y salidas el mismo día en el inventario."
        ],
        checklistDia1: [
          "Ubicación de zonas de recepción, stock y despacho.",
          "Uso de guía de remisión y registro de inventario.",
          "Normas de carga segura y orden de pasillos."
        ]
      },
      quizzes: [
        {
          day: 1,
          format: "Texto",
          topic: "Recepción de proveedores",
          question: "Si faltan cajas frente a la guía y el chofer tiene prisa, ¿qué haces?",
          options: [
            "Firmar completo para ayudarlo",
            "Contar todo, anotar el faltante exacto en la guía y avisar al encargado antes de firmar",
            "Rechazar sin mirar"
          ],
          correctIndex: 1
        },
        {
          day: 2,
          format: "Texto",
          topic: "Método PEPS",
          question: "¿Qué significa PEPS en almacén?",
          options: [
            "Guardar lo nuevo adelante",
            "Primero en Entrar, Primero en Salir para evitar vencimientos",
            "Apilar sin orden"
          ],
          correctIndex: 1
        },
        {
          day: 3,
          format: "Audio",
          topic: "Ergonomía de carga",
          question: "¿Cómo debes levantar una caja pesada del piso?",
          options: [
            "Doblando la espalda recta sin flexionar rodillas",
            "Flexionando rodillas con la carga pegada al cuerpo",
            "De un tirón rápido"
          ],
          correctIndex: 1
        },
        {
          day: 4,
          format: "Texto",
          topic: "Control de mermas",
          question: "Si encuentras un producto dañado o vencido, ¿qué haces?",
          options: [
            "Esconderlo atrás",
            "Separarlo en zona de merma y reportarlo para ajuste de stock",
            "Despacharlo igual"
          ],
          correctIndex: 1
        },
        {
          day: 5,
          format: "Texto",
          topic: "Preparación de pedidos",
          question: "¿Cómo evitas errores al armar un pedido de despacho?",
          options: [
            "Hacer doble conteo contra nota de pedido antes de embalar",
            "Calcular al ojo",
            "Enviar lo que falte después sin avisar"
          ],
          correctIndex: 0
        },
        {
          day: 6,
          format: "Audio",
          topic: "Seguridad en pasillos",
          question: "¿Por qué los pasillos y extintores deben permanecer libres?",
          options: [
            "Para tránsito seguro y evacuación rápida en emergencia",
            "Solo para visitas",
            "No importa si es temporal"
          ],
          correctIndex: 0
        },
        {
          day: 7,
          format: "Texto",
          topic: "Cierre de inventario",
          question: "Al terminar el turno, ¿qué deja ordenado el stock?",
          options: [
            "Movimientos registrados en el sistema y zona barrida",
            "Anotar en papel suelto para la próxima semana",
            "Dejar cajas abiertas en el piso"
          ],
          correctIndex: 0
        }
      ]
    }
  };

  function inferRoleKeyFromTitle(title) {
    const t = (title || "")
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "");
    if (/(limpieza|aseo|conserj|mantenimiento de local)/.test(t)) return "limpieza";
    if (/(mecanico|automotriz|moto|motor|taller mecanico)/.test(t)) return "mecanico";
    if (/(soldad|estructuras|metal|tig|mig|smaw)/.test(t)) return "soldador";
    if (/(seguridad|vigilant|porter|resguardo)/.test(t)) return "seguridad";
    if (/(almacen|logistic|bodeg|inventari|despacho)/.test(t)) return "almacen";
    if (/(cajer|caja|pos|tienda|minimarket|bodega)/.test(t)) return "cajero";
    if (/(asesor|call|telefon|soporte|televentas)/.test(t)) return "asesor";
    if (/(delivery|repartidor|motorizado|courier|mensajer)/.test(t)) return "delivery";
    if (/(mozo|meser|salon|restaurante|camarer|bartender|barista)/.test(t)) return "mozo";
    return "custom";
  }

  function getDefaultQuestionsForVacancy(title, roleKey, schedule) {
    const cleanTitle = title || "el puesto";
    const cleanSchedule = schedule || "el horario indicado";
    const resolvedKey = roleKey && roleKey !== "auto" ? roleKey : inferRoleKeyFromTitle(cleanTitle);

    const roleSpecificMap = {
      mozo: [
        { category: "disponibilidad", text: `Este puesto requiere horario ${cleanSchedule}. ¿Cuál es tu disponibilidad real y qué tan cerca vives del local?` },
        { category: "experiencia", text: "Cuéntanos con tus palabras tu experiencia atendiendo mesas, usando comandas o trabajando en restaurante/café." },
        { category: "tecnica", text: "¿Cómo organizas varios pedidos a la vez en hora punta sin confundir mesas ni olvidar requerimientos (como alergias)?" },
        { category: "situacional", text: "Un cliente está molesto porque su plato tardó 25 minutos en hora punta. ¿Cómo actuarías paso a paso?" },
        { category: "actitud", text: "¿Qué es lo más importante para ti al trabajar en equipo entre salón, cocina y caja?" }
      ],
      cajero: [
        { category: "disponibilidad", text: `El horario requerido es ${cleanSchedule}. ¿Tienes disponibilidad completa en esos turnos y fines de semana?` },
        { category: "experiencia", text: "¿Qué experiencia tienes manejando caja, POS, billetes o cobros por Yape/Plin/transferencia?" },
        { category: "tecnica", text: "¿Qué pasos sigues para evitar descuadres de caja al dar vuelto o validar pagos digitales?" },
        { category: "situacional", text: "Un cliente pide devolver un producto sin boleta y hay fila esperando detrás. ¿Cómo manejas la situación?" },
        { category: "actitud", text: "Cuéntanos cómo mantienes la calma y la amabilidad cuando hay mucha cola en hora punta." }
      ],
      asesor: [
        { category: "disponibilidad", text: `El turno requerido es ${cleanSchedule}. ¿Cuentas con disponibilidad estable para cumplir ese horario?` },
        { category: "experiencia", text: "Describe tu experiencia previa en call center, atención telefónica o uso de sistemas CRM." },
        { category: "tecnica", text: "¿Qué información debes validar y registrar durante y después de una llamada de atención?" },
        { category: "situacional", text: "Un cliente llama muy alterado por un cobro duplicado y amenaza con cancelar. ¿Cómo conduces la llamada?" },
        { category: "actitud", text: "¿Cómo manejas el ritmo de varias llamadas difíciles seguidas sin perder empatía?" }
      ],
      delivery: [
        { category: "disponibilidad", text: `Requerimos cobertura en ${cleanSchedule}. ¿Tienes disponibilidad y conoces bien las rutas de la zona?` },
        { category: "experiencia", text: "Cuéntanos tu experiencia como repartidor, manejo de moto/bici y documentos vigentes (licencia/SOAT si aplica)." },
        { category: "tecnica", text: "¿Qué revisas en el pedido antes de salir y cómo proteges bebidas o alimentos calientes durante el trayecto?" },
        { category: "situacional", text: "Llegas a entregar un pedido y el cliente no contesta el teléfono tras 5 minutos. ¿Qué pasos sigues?" },
        { category: "actitud", text: "Si hay tráfico fuerte y sabes que llegarás unos minutos tarde, ¿cómo actúas?" }
      ],
      limpieza: [
        { category: "disponibilidad", text: `El turno requerido es ${cleanSchedule}. ¿Puedes cubrir ese horario con puntualidad?` },
        { category: "experiencia", text: "Cuéntanos dónde has trabajado antes haciendo limpieza o mantenimiento y qué tareas realizabas." },
        { category: "tecnica", text: "¿Qué cuidados de seguridad tienes al trapear pasadizos y al usar insumos químicos como lejía o desinfectantes?" },
        { category: "situacional", text: "Notas un derrame de líquido o aceite en una zona donde transitan clientes. ¿Cómo actúas de inmediato?" },
        { category: "actitud", text: "¿Cómo organizas tu rutina diaria para cumplir todas las áreas sin descuidar baños ni zonas comunes?" }
      ],
      mecanico: [
        { category: "disponibilidad", text: `El taller opera en ${cleanSchedule}. ¿Tienes disponibilidad para ese horario?` },
        { category: "experiencia", text: "Describe qué tipos de vehículos y reparaciones has realizado (frenos, suspensión, afinamiento, diagnóstico, etc.)." },
        { category: "tecnica", text: "¿Qué medidas de seguridad y herramientas utilizas antes de trabajar debajo de un vehículo y al ajustar ruedas?" },
        { category: "situacional", text: "Al desarmar un vehículo descubres una falla grave que no estaba en el presupuesto inicial. ¿Qué haces antes de repararla?" },
        { category: "actitud", text: "¿Cómo mantienes tu bahía de trabajo ordenada y aseguras la calidad antes de entregar un vehículo al cliente?" }
      ],
      soldador: [
        { category: "disponibilidad", text: `El horario de trabajo es ${cleanSchedule}. ¿Tienes disponibilidad completa y puedes trasladarte al taller/obra?` },
        { category: "experiencia", text: "Cuéntanos tu experiencia soldando (procesos SMAW/electrodo, MIG o TIG), qué materiales trabajaste y si lees planos básicos." },
        { category: "tecnica", text: "¿Qué equipo de protección personal (EPP) usas y cómo preparas el metal antes de tirar un cordón?" },
        { category: "situacional", text: "Te piden soldar de urgencia cerca de cajas de cartón o solventes. ¿Qué haces antes de encender la máquina?" },
        { category: "actitud", text: "¿Cómo verificas que una estructura quedó a escuadra y con buena terminación antes de entregarla?" }
      ],
      seguridad: [
        { category: "disponibilidad", text: `El puesto es en turno ${cleanSchedule}. ¿Tienes disponibilidad para turnos rotativos o nocturnos si se requiere?` },
        { category: "experiencia", text: "Cuéntanos tu experiencia en vigilancia, control de accesos o atención en puerta." },
        { category: "tecnica", text: "¿Qué datos registras al ingresar un visitante o proveedor y qué revisas durante una ronda preventiva?" },
        { category: "situacional", text: "Una persona sin identificación insiste en entrar fuera de horario diciendo que conoce al dueño. ¿Cómo actúas?" },
        { category: "actitud", text: "¿Qué harías si llega la hora de tu salida pero tu relevo aún no aparece?" }
      ],
      almacen: [
        { category: "disponibilidad", text: `El horario del almacén es ${cleanSchedule}. ¿Puedes cumplir ese horario con puntualidad?` },
        { category: "experiencia", text: "Cuéntanos tu experiencia en almacén, recepción de mercadería, inventarios o armado de pedidos." },
        { category: "tecnica", text: "¿Qué significa trabajar con rotación PEPS y qué cuidados tienes al levantar cajas pesadas?" },
        { category: "situacional", text: "Llega un proveedor con 3 cajas faltantes según la guía, pero el chofer dice que tiene prisa. ¿Cómo procedes?" },
        { category: "actitud", text: "¿Cómo evitas errores al preparar pedidos cuando hay varios despachos al mismo tiempo?" }
      ]
    };

    const list = roleSpecificMap[resolvedKey] || [
      { category: "disponibilidad", text: `Este puesto de ${cleanTitle} requiere horario ${cleanSchedule}. ¿Cuál es tu disponibilidad real?` },
      { category: "experiencia", text: `Cuéntanos con tus palabras tu experiencia previa relacionada con ${cleanTitle} o trabajos similares.` },
      { category: "tecnica", text: `¿Qué herramientas, procedimientos o normas de seguridad consideras más importantes al trabajar como ${cleanTitle}?` },
      { category: "situacional", text: `Si surge un problema inesperado o un cliente/encargado está molesto por una demora en ${cleanTitle}, ¿cómo actuarías?` },
      { category: "actitud", text: "¿Por qué te interesa este puesto y qué aportas al equipo en el día a día?" }
    ];

    return list.map((q, idx) => ({
      id: "q-" + (idx + 1),
      category: q.category,
      text: q.text
    }));
  }

  function createInitialState() {
    return {
      businessName: "Restaurante & Café El Buen Sabor",
      ownerName: "Carlos Mendoza",
      hoursSavedWeekly: 7.5,
      vacancies: [
        {
          id: "vac-mozo",
          title: "Mozo / Atención en Salón",
          roleKey: "mozo",
          rubro: "Restaurante",
          schedule: "Turno tarde/noche (mar-dom)",
          status: "Activa",
          totalApplicantsFiltered: 34,
          createdDaysAgo: 2,
          questions: getDefaultQuestionsForVacancy(
            "Mozo / Atención en Salón",
            "mozo",
            "Turno tarde/noche (mar-dom)"
          )
        },
        {
          id: "vac-cajero",
          title: "Cajero / Atención en Tienda",
          roleKey: "cajero",
          rubro: "Comercio minorista",
          schedule: "Turno mañana (lun-sab)",
          status: "Activa",
          totalApplicantsFiltered: 22,
          createdDaysAgo: 3,
          questions: getDefaultQuestionsForVacancy(
            "Cajero / Atención en Tienda",
            "cajero",
            "Turno mañana (lun-sab)"
          )
        },
        {
          id: "vac-asesor",
          title: "Asesor Telefónico de Soporte",
          roleKey: "asesor",
          rubro: "Call center pequeño",
          schedule: "Full time L-V + sábados",
          status: "Activa",
          totalApplicantsFiltered: 19,
          createdDaysAgo: 1,
          questions: getDefaultQuestionsForVacancy(
            "Asesor Telefónico de Soporte",
            "asesor",
            "Full time L-V + sábados"
          )
        }
      ],
      invites: [
        {
          id: "inv-demo-101",
          vacancyId: "vac-mozo",
          candidateHint: "Postulante invitado #101",
          status: "Pendiente",
          createdAt: "Hoy",
          candidateId: null
        },
        {
          id: "inv-demo-102",
          vacancyId: "vac-cajero",
          candidateHint: "Camila Torres",
          status: "Completada",
          createdAt: "Ayer",
          candidateId: "cand-5"
        }
      ],
      candidates: [
        {
          id: "cand-1",
          vacancyId: "vac-mozo",
          name: "Lucía Paredes",
          phone: "+51 984 210 331",
          score: 94,
          breakdown: { disponibilidad: 96, experiencia: 90, habilidadesBlandas: 95 },
          summary:
            "2 años en pollería/restaurante con alta demanda. Disponibilidad inmediata tarde/noche y fines de semana. Responde con empatía y solución proactiva ante demoras.",
          status: "terna",
          consent: true,
          transcript: [
            { sender: "bot", text: "Hola Lucía, soy el asistente TalentoÁgil AI. ¿Confirmas que autorizas el uso de tus respuestas solo para esta postulación?" },
            { sender: "user", text: "Sí, autorizo." },
            { sender: "bot", text: "¿Tienes disponibilidad de martes a domingo en turno tarde/noche?" },
            { sender: "user", text: "Sí, tengo disponibilidad completa en ese horario y vivo a 15 minutos del local." },
            { sender: "bot", text: "¿Cuánta experiencia tienes en salón y cómo actuarías si un cliente reclama por demora?" },
            { sender: "user", text: "Trabajé 2 años de moza. Le pediría disculpas con calma, revisaría en cocina el tiempo exacto y le llevaría cortesía o agua mientras sale su plato." }
          ]
        },
        {
          id: "cand-2",
          vacancyId: "vac-mozo",
          name: "Diego Quispe",
          phone: "+51 971 445 102",
          score: 88,
          breakdown: { disponibilidad: 92, experiencia: 84, habilidadesBlandas: 88 },
          summary:
            "1 año como mesero en café bistró. Buena disposición en fin de semana, manejo ordenado de comandas y trato respetuoso bajo presión.",
          status: "terna",
          consent: true,
          transcript: [
            { sender: "bot", text: "Hola Diego, ¿confirmas tu consentimiento para evaluar tu postulación?" },
            { sender: "user", text: "Sí, acepto." },
            { sender: "user", text: "Tengo 1 año de experiencia, puedo trabajar tardes y fines de semana sin problema. Ante un reclamo mantengo respeto y aviso al encargado." }
          ]
        },
        {
          id: "cand-3",
          vacancyId: "vac-mozo",
          name: "Valeria Rojas",
          phone: "+51 962 883 019",
          score: 83,
          breakdown: { disponibilidad: 85, experiencia: 76, habilidadesBlandas: 89 },
          summary:
            "6 meses en fast food, excelente trato al cliente y rapidez. Requiere breve inducción en carta de salón.",
          status: "terna",
          consent: true,
          transcript: [
            { sender: "user", text: "Sí autorizo. Puedo turno tarde, trabajé 6 meses atendiendo público y siempre escucho al cliente antes de responder." }
          ]
        },
        {
          id: "cand-4",
          vacancyId: "vac-mozo",
          name: "Marco Díaz",
          phone: "+51 945 119 882",
          score: 61,
          breakdown: { disponibilidad: 45, experiencia: 75, habilidadesBlandas: 64 },
          summary:
            "Tiene experiencia previa pero no puede trabajar sábados ni domingos por estudios.",
          status: "filtered",
          consent: true,
          transcript: [
            { sender: "user", text: "Autorizo. Solo puedo lunes a viernes hasta las 6 pm." }
          ]
        },
        {
          id: "cand-5",
          vacancyId: "vac-cajero",
          name: "Camila Torres",
          phone: "+51 991 304 511",
          score: 92,
          breakdown: { disponibilidad: 95, experiencia: 90, habilidadesBlandas: 91 },
          summary:
            "Experiencia de 1.5 años en minimarket con POS, Yape/Plin y arqueo diario sin faltantes. Calma para manejar filas.",
          status: "terna",
          consent: true,
          transcript: [
            { sender: "user", text: "Autorizo. Puedo mañanas lun-sab. Manejé caja y POS año y medio; ante devolución sin boleta explico con amabilidad y llamo al encargado para no frenar la cola." }
          ]
        },
        {
          id: "cand-6",
          vacancyId: "vac-cajero",
          name: "Jorge Salinas",
          phone: "+51 955 720 140",
          score: 85,
          breakdown: { disponibilidad: 88, experiencia: 82, habilidadesBlandas: 85 },
          summary:
            "8 meses en farmacia de turno mañana. Preciso en conteo y validación de pagos digitales.",
          status: "terna",
          consent: true,
          transcript: [
            { sender: "user", text: "Sí autorizo. Experiencia de 8 meses en caja de farmacia, disponible mañanas." }
          ]
        },
        {
          id: "cand-7",
          vacancyId: "vac-asesor",
          name: "Andrea Vega",
          phone: "+51 938 661 904",
          score: 91,
          breakdown: { disponibilidad: 90, experiencia: 92, habilidadesBlandas: 92 },
          summary:
            "2 años en mesa de ayuda telefónica. Excelente dicción, escucha activa y experiencia tipificando en CRM.",
          status: "terna",
          consent: true,
          transcript: [
            { sender: "user", text: "Autorizo. Trabajé 2 años en call center de telecomunicaciones; dejo hablar al cliente, empatizo y doy fecha concreta de solución." }
          ]
        }
      ],
      onboardingEmployees: [
        {
          id: "onb-1",
          name: "Sofía Huamán",
          roleKey: "mozo",
          startDate: "Hace 4 días",
          currentDay: 4,
          completedDays: [1, 2, 3],
          masteredTopics: [
            "Protocolo de bienvenida y carta",
            "Manejo de demoras y reclamos",
            "Venta sugerida y combos"
          ],
          weakTopics: ["Alergias e intolerancias (repaso en curso)"],
          manualSentViaWhatsApp: true
        },
        {
          id: "onb-2",
          name: "Kevin Chávez",
          roleKey: "cajero",
          startDate: "Hace 2 días",
          currentDay: 2,
          completedDays: [1],
          masteredTopics: ["Apertura y fondo de caja"],
          weakTopics: ["Validación de pagos digitales y POS"],
          manualSentViaWhatsApp: true
        }
      ],
      climateSurveys: [
        {
          id: "cli-1",
          employeeName: "María González",
          roleLabel: "Moza — Turno noche",
          tenure: "3 meses",
          date: "Encuesta quincenal (ayer)",
          responseText:
            "Me gusta el equipo, pero llevo dos semanas cubriendo cierres seguidos y salgo muy agotada. Siento que no alcanza el tiempo para descansar.",
          sentiment: "Riesgo Alto",
          sentimentScore: 28,
          riskLevel: "high",
          reason: "Fatiga acumulada por turnos nocturnos consecutivos y percepción de sobrecarga.",
          suggestedAction: "Ajustar turno de cierre y conversar 10 min esta semana",
          actionOptions: [
            "Ajustar rotación de turnos de cierre",
            "Conversación 1 a 1 con el dueño",
            "Reconocer esfuerzo en equipo"
          ],
          resolved: false,
          actionTaken: null
        },
        {
          id: "cli-2",
          employeeName: "Luis Ramírez",
          roleLabel: "Cajero — Turno mañana",
          tenure: "2 meses",
          date: "Encuesta quincenal (hace 2 días)",
          responseText:
            "Todo bien en general, aunque a veces en hora punta falta apoyo para embolsar pedidos y la fila se pone tensa.",
          sentiment: "Riesgo Medio",
          sentimentScore: 54,
          riskLevel: "medium",
          reason: "Fricción operativa en horas pico sin apoyo temporal en caja.",
          suggestedAction: "Asignar apoyo de 1 hora en pico de mediodía",
          actionOptions: [
            "Asignar apoyo en hora punta",
            "Revisar flujo de caja con equipo",
            "Conversación breve de seguimiento"
          ],
          resolved: false,
          actionTaken: null
        },
        {
          id: "cli-3",
          employeeName: "Paula Navarro",
          roleLabel: "Asesora Telefónica",
          tenure: "5 meses",
          date: "Encuesta quincenal (hace 2 días)",
          responseText:
            "Muy contenta, los guiones nuevos ayudaron bastante y el ambiente con mis compañeros está súper tranquilo.",
          sentiment: "Positivo",
          sentimentScore: 91,
          riskLevel: "low",
          reason: "Alta satisfacción y claridad en herramientas de trabajo.",
          suggestedAction: "Mantener reconocimiento mensual",
          actionOptions: ["Enviar reconocimiento por WhatsApp"],
          resolved: true,
          actionTaken: "Reconocimiento enviado"
        },
        {
          id: "cli-4",
          employeeName: "Bryan Castro",
          roleLabel: "Repartidor Delivery",
          tenure: "4 meses",
          date: "Encuesta quincenal (hace 3 días)",
          responseText:
            "Bien con las rutas, los horarios se respetan y el pago puntual motiva.",
          sentiment: "Positivo",
          sentimentScore: 86,
          riskLevel: "low",
          reason: "Estabilidad horaria y cumplimiento percibido.",
          suggestedAction: "Sin alertas",
          actionOptions: ["Mantener seguimiento quincenal"],
          resolved: true,
          actionTaken: "Seguimiento al día"
        }
      ]
    };
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        const fresh = createInitialState();
        saveState(fresh);
        return fresh;
      }
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed.invites)) {
        parsed.invites = createInitialState().invites;
      }
      if (Array.isArray(parsed.vacancies)) {
        parsed.vacancies = parsed.vacancies.map((v) => {
          if (!Array.isArray(v.questions) || !v.questions.length) {
            return {
              ...v,
              questions: getDefaultQuestionsForVacancy(v.title, v.roleKey, v.schedule)
            };
          }
          return v;
        });
      }
      return parsed;
    } catch (e) {
      return createInitialState();
    }
  }

  function saveState(state) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (e) {
      // Fallback silencioso si localStorage está restringido
    }
  }

  function resetState() {
    const fresh = createInitialState();
    saveState(fresh);
    return fresh;
  }

  function saveDemoLead(lead) {
    try {
      const existing = JSON.parse(localStorage.getItem(DEMO_LEADS_KEY) || "[]");
      existing.unshift({ ...lead, createdAt: new Date().toISOString() });
      localStorage.setItem(DEMO_LEADS_KEY, JSON.stringify(existing));
      return existing;
    } catch (e) {
      return [lead];
    }
  }

  function getDemoLeads() {
    try {
      return JSON.parse(localStorage.getItem(DEMO_LEADS_KEY) || "[]");
    } catch (e) {
      return [];
    }
  }

  function recomputeTernaForVacancy(state, vacancyId) {
    const activeCands = (state.candidates || [])
      .filter(
        (c) =>
          c.vacancyId === vacancyId &&
          c.status !== "hired" &&
          c.status !== "discarded"
      )
      .sort((a, b) => b.score - a.score);

    activeCands.forEach((c, idx) => {
      c.status = idx < 3 ? "terna" : "filtered";
    });
  }

  function createUniqueInvite(state, { vacancyId, candidateHint }) {
    if (!Array.isArray(state.invites)) state.invites = [];
    const token =
      "inv-" +
      Math.random().toString(36).substring(2, 6) +
      "-" +
      Date.now().toString().slice(-4);
    const invite = {
      id: token,
      vacancyId,
      candidateHint: (candidateHint || "").trim() || "Postulante sin nombre previo",
      status: "Pendiente",
      createdAt: "Ahora",
      candidateId: null
    };
    state.invites.unshift(invite);
    saveState(state);
    return invite;
  }

  function buildInviteUrl(invite) {
    const base = new URL("postular.html", window.location.href);
    base.searchParams.set("vac", invite.vacancyId);
    base.searchParams.set("invite", invite.id);
    if (
      invite.candidateHint &&
      invite.candidateHint !== "Postulante sin nombre previo" &&
      !invite.candidateHint.startsWith("Postulante invitado")
    ) {
      base.searchParams.set("name", invite.candidateHint);
    }
    return base.toString();
  }

  function buildWorkerUrl(mode, empId) {
    const base = new URL("postular.html", window.location.href);
    base.searchParams.set("mode", mode);
    if (empId) base.searchParams.set("emp", empId);
    return base.toString();
  }

  function buildPublicVacancyUrl(vacancyId) {
    const base = new URL("postular.html", window.location.href);
    base.searchParams.set("vac", vacancyId);
    return base.toString();
  }

  function getAccounts() {
    try {
      const raw = localStorage.getItem(ACCOUNTS_KEY);
      if (!raw) return [DEFAULT_ACCOUNT];
      const list = JSON.parse(raw);
      if (!Array.isArray(list) || !list.length) return [DEFAULT_ACCOUNT];
      return list;
    } catch (e) {
      return [DEFAULT_ACCOUNT];
    }
  }

  function authenticate(email, password) {
    const cleanEmail = (email || "").trim().toLowerCase();
    const cleanPass = (password || "").trim();
    const acc = getAccounts().find(
      (a) => a.email.toLowerCase() === cleanEmail && a.password === cleanPass
    );
    if (!acc) return null;
    const session = {
      email: acc.email,
      ownerName: acc.ownerName,
      businessName: acc.businessName,
      role: acc.role || "Administrador RR.HH.",
      loggedInAt: new Date().toISOString()
    };
    try {
      localStorage.setItem(SESSION_KEY, JSON.stringify(session));
    } catch (e) {}
    return session;
  }

  function registerAccount({ ownerName, businessName, email, password }) {
    const cleanEmail = (email || "").trim().toLowerCase();
    const cleanPass = (password || "").trim();
    const accounts = getAccounts();
    if (accounts.some((a) => a.email.toLowerCase() === cleanEmail)) {
      return { error: "Ese correo ya está registrado. Inicia sesión con tu contraseña." };
    }
    const newAcc = {
      email: cleanEmail,
      password: cleanPass,
      ownerName: (ownerName || "").trim(),
      businessName: (businessName || "").trim(),
      role: "Dueño / Administrador RR.HH."
    };
    accounts.push(newAcc);
    try {
      localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(accounts));
    } catch (e) {}

    // Actualizar nombre de empresa y dueño en el estado demo
    const st = loadState();
    st.ownerName = newAcc.ownerName;
    st.businessName = newAcc.businessName;
    saveState(st);

    const session = authenticate(cleanEmail, cleanPass);
    return { session };
  }

  function getCurrentSession() {
    try {
      const raw = localStorage.getItem(SESSION_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch (e) {
      return null;
    }
  }

  function logoutSession() {
    try {
      localStorage.removeItem(SESSION_KEY);
    } catch (e) {}
  }

  function getGeminiKey() {
    try {
      return localStorage.getItem(GEMINI_KEY_STORAGE) || "";
    } catch (e) {
      return "";
    }
  }

  function setGeminiKey(key) {
    try {
      const clean = (key || "").trim();
      if (clean) localStorage.setItem(GEMINI_KEY_STORAGE, clean);
      else localStorage.removeItem(GEMINI_KEY_STORAGE);
    } catch (e) {
      // Silencioso
    }
  }

  global.TalentoData = {
    ROLE_TEMPLATES,
    DEFAULT_ACCOUNT,
    inferRoleKeyFromTitle,
    getDefaultQuestionsForVacancy,
    getGeminiKey,
    setGeminiKey,
    authenticate,
    registerAccount,
    getCurrentSession,
    logoutSession,
    loadState,
    saveState,
    resetState,
    saveDemoLead,
    getDemoLeads,
    recomputeTernaForVacancy,
    createUniqueInvite,
    buildInviteUrl,
    buildPublicVacancyUrl,
    buildWorkerUrl
  };
})(window);
