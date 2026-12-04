// Archivos planos · Planos SEGAS · Cantidades a adquirir por compradores (declaración trimestral).
// Reemplaza el Excel "Archivo plano Declaracion Compradores.xlsm":
//   CUADRO TRIM (una línea por punto y combinación de demanda, con listas validadas)
//   -> GENERADOR (cada línea repetida en los 40 TEE, con los códigos del plano)
//   -> datos.csv (macro ExportarRangoACSV_Subasta: columnas A:H separadas por coma, sin títulos, CRLF).
// Los códigos son los de la hoja LISTAS de ese Excel.

      const SEGCANT_OPERADOR = {GEAM:'234262', ATK:'234312'};

      // LISTAS!A5:F14 · combinaciones demanda esencial (artículo 2.2.2.1.4 del Decreto 1073 de 2015)
      const SEGCANT_COMBINACIONES = [
        ['Estaciones de compresión del SNT', 1, 'No Regulado', 2, 'Esencial', 1],
        ['Residenciales y pequeños usuarios comerciales', 2, 'Regulado', 1, 'Esencial', 1],
        ['GNVC', 3, 'No Regulado', 2, 'Esencial', 1],
        ['Refinería', 4, 'No Regulado', 2, 'Esencial', 1],
        ['Industrial', 5, 'No Regulado', 2, 'No Esencial', 2],
        ['Comercial', 6, 'Regulado', 1, 'No Esencial', 2],
        ['Industrial', 5, 'Regulado', 1, 'No Esencial', 2],
        ['Petroquímica', 7, 'No Regulado', 2, 'No Esencial', 2],
        ['Generación Térmica', 8, 'No Regulado', 2, 'No Esencial', 2],
        ['Petrolero', 9, 'No Regulado', 2, 'No Esencial', 2]
      ].map(([categoria, codCategoria, demanda, codDemanda, esencial, codEsencial])=>({categoria, codCategoria, demanda, codDemanda, esencial, codEsencial}));

      const SEGCANT_DEMANDAS = ['No Regulado', 'Regulado'];
      const SEGCANT_ESENCIALES = ['Esencial', 'No Esencial'];
      const SEGCANT_CATEGORIAS = [...new Set(SEGCANT_COMBINACIONES.map(c=>c.categoria))];

      // LISTAS!C18:D485 · [punto de entrega, código]
      const SEGCANT_PUNTOS = [["ABANICO",73],["ABARCO",391],["ABEJAS",95],["ACAE SAN MIGUEL",266],["ACORDEÓN",375],["ACORDIONERO",96],["ADALIA",398],["AGAPANTO",411],["AGUAS BLANCAS",358],["AGUAS VIVAS",425],["AGUAZUL",258],["AKACIAS",97],["ALBOKA",436],["AMBROSIA",458],["ANDINA",359],["APAMATE",98],["APIAY",13],["ARAGUATO",99],["ARANDALA",378],["ARANDALA CIÉNAGA DE ORO",475],["ARANDALA PORQUERO",476],["ARAUCA",100],["ARDILLA",284],["ARIANNA",94],["ARJONA",257],["ARMENIA",5],["ARRAYAN",101],["ARRECIFE",379],["AVISPA",285],["AZOGUE",484],["AZOR",360],["BALCON",103],["BALLENA",39],["BARQUEREÑA",104],["BARRANCABERMEJA",1],["BARRANQUILLA",42],["BAYONERO",419],["BEGONIA",105],["BLOQUE ESPERANZA (Campo Mayor)",253],["BLOQUE ESPERANZA (Prueba Extensa)",254],["BLOQUE VIM 21",429],["BLOQUE VIM 5",255],["BOLIVAR",305],["BONANZA",267],["BONGA",498],["BONGA MAMEY",75],["BOQUERÓN",245],["BOQUETE",385],["BORAL",501],["BORANDA",399],["BREMEN JOBO",260],["BREVA-1",307],["BRISAS",107],["BRISASB R",328],["BRUJO",493],["BUCARAMANGA",18],["BUENOS AIRES",28],["BULLERENGUE",233],["CAIPAL",464],["CALDAS VIEJO",65],["CALI",6],["CALONA",108],["CAMPO LA BELLEZA",426],["CAMPO RICO",109],["CAMPO SANTIAGO",70],["CAMPOS DE SANTANDER",427],["CANAGUAY",286],["CANAGUEY",111],["CANDALAY",112],["CANDELILLA",287],["CANTAGALLO",54],["CANTAGALLO R",326],["CAÑAFLECHA",110],["CAÑAHUATE",263],["CAÑANDONGA",300],["CAÑO DUYA",113],["CAÑO GANDUL",114],["CAÑO GARZA",115],["CAÑO GARZA ESTE",450],["CAÑO GARZA NORTE",451],["CAÑO LIMON",116],["CAÑO RONDON",117],["CAÑO YARUMAL",118],["CAPACHOS",268],["CAPACHOS SUR",465],["CAPELLA",412],["CAPURE",288],["CAPYBARA",490],["CARACARA SUR A",407],["CARACARA SUR BC",408],["CARAMBOLO",502],["CARAMELO",77],["CARIBE",269],["CARICARE",119],["CARMENTEA",120],["CARTAGENA",43],["CARUPANA",121],["CARUTO",289],["CASABE",122],["CASABE ESTACION CONDOR",533],["CASABE SUR",409],["CASONA",123],["CEBU",124],["CEIBO",290],["CENTAURO SUR",466],["CENTAUROS",68],["CERRITO",72],["CERRO GORDO",76],["CERRO MATOSO",239],["CHACHARO",125],["CHAPARRITO",126],["CHAPARRO",127],["CHENCHE",386],["CHICHIMENE",128],["CHICORAL",30],["CHIPIRON",129],["CHIRIMIA",486],["CHUCHUPA",130],["CHUIRA",131],["CHURUYACO",270],["CICUCO",380],["CLARINETE",236],["CLAXON",437],["CLUSTER SAN ROQUE",513],["CLUSTER TISQUIRAMA",514],["COBRA",291],["COGUA",10],["COHEMBI",132],["COLON",133],["COMPAE",134],["COMPRESORA LLANITO",515],["COMPRESORA YARIGUÍ",516],["CORAZON",135],["CORAZON 9",136],["CORAZON WEST",137],["CORCEL A",292],["CORCEL C",293],["CORCEL D",294],["CORCEL E",295],["COREN",138],["CORENSUR",503],["CORNAMUSA",435],["COROCORA",139],["CORRALES",237],["CORSUR",140],["COSECHA",467],["COSTAYACO",141],["COTORRA",296],["CRAVO",142],["CRAVO ESTE",452],["CRAVO SUR",453],["CRISTALINA",410],["CUCUTA",27],["CUERVA",143],["CUERVA NORESTE",481],["CUERVA OESTE",403],["CUERVA SUR",404],["CUERVA SUROESTE",454],["CUMPLIDOR",416],["CUPIAGUA",53],["CUPIAGUA EN RECETOR",496],["CUPIAGUA SUR",262],["CURITO",361],["CUSIANA",12],["CUSIANA NORTE",363],["DANES",504],["DINA CRETACEO",144],["DINA ECOPETROL",82],["DINA NORTE",364],["DINA TERCIARIO",145],["DIVIDIVI",494],["EL CENTRO",56],["EL DIFICIL",93],["EL NIÑO",463],["EL PORVENIR",11],["EPM No Regulado",265],["EPM Regulado",264],["ESPADARTE",297],["ESPINO",146],["ESTACIÓN BALLENA",517],["ESTERO",505],["EXPORTACIÓN VENEZUELA BALLENA",240],["FINN",420],["FLAMENCOS",506],["FLANDES",38],["FLOREÑA",34],["FORTUNA",449],["FRESA",439],["FUSAGASUGA",22],["GAITAS",448],["GALA DE MARES",271],["GALÁN",246],["GALEMBO",421],["GARZAS",147],["GBS_F",48],["GBS_I",47],["GCARIBE CAMPOS MENORES",234],["GIBRALTAR",19],["GIGANTE",413],["GIRASOL",394],["GRANADA",69],["GUADUAS",71],["GUADUAS DINDAL RIO SECO B",366],["GUALANDAY",7],["GUAMA",241],["GUANAPALO",148],["GUANDO",21],["GUANDO SW",405],["GUANDO T",500],["GUARILAQUE",149],["GUARROJO",459],["GUASAR",150],["GUAYUYACO",151],["HOBO",23],["HOBO-HUILA",473],["HOCOL",243],["HORMIGA",272],["HURÓN",302],["IBAGUE",29],["IBAMACA",460],["IMPORTACIÓN VENEZUELA BALLENA",238],["ISTANBUL",489],["JACAMAR",507],["JACANA",445],["JAMUNDI",74],["JAZMIN",395],["JIBA",152],["JIBA UNIFICADO",422],["JOBO",45],["JORCAN",153],["JORDAN",455],["JORDAN ESTE",456],["JORDAN NORTE",457],["JUANAMBU",154],["JUAPE",367],["JUGLAR",155],["KANANASKIS",156],["KATANA",157],["KM 8 R",327],["KONA",159],["LA BELLEZA",9],["LA CAÑADA NORTE",160],["LA CASONA",161],["LA CIRA INFANTAS",85],["LA CRECIENTE",40],["LA ESTANCIA",303],["LA FLORA",162],["LA GLORIA",163],["LA GLORIA NORTE",401],["LA HOCHA",164],["LA JAGUA",165],["LA LOMA",306],["LA MAMI",41],["LA PUNTA",63],["LA SALINA",166],["LABRADOR",508],["LAS ACACIAS",167],["LAS MARACAS",168],["LIEBRE",169],["LISAMA",62],["LLANITO",55],["LOMA LARGA",170],["LORO",273],["LOS ANGELES",171],["LOS POTROS",172],["LULO",440],["MACANA",423],["MÁGICO",492],["MAMEY",173],["MAMONAL",46],["MANA",87],["MANAMO",298],["MANSOYA",274],["MARACAS",174],["MARIA CONCHITA",433],["MARÍA CONCHITA PK 33+130",434],["MARIQUITA",3],["MARY",175],["MATACHIN NORTE",387],["MATACHIN SUR",388],["MATACHINES",84],["MEDELLIN",33],["MEDINA",509],["MERECUMBE",381],["MIRADOR",442],["MIRAFLOR",177],["MIRTO",414],["MONO ARAÑA",406],["MONTAÑUELO",8],["MOQUETA",178],["MORICHAL",16],["MORICHE",396],["MORROCOY",179],["NANCY",417],["NARE",397],["NARE SUR",468],["NEIVA",37],["NELSON",89],["NELSON CIÉNAGA DE ORO",251],["NELSON PORQUERO",250],["NÍSPERO - TROMBÓN",249],["NO CONECTADO",242],["NO MIRADOR",443],["NUTRIA",275],["OBOE",252],["OCARINA",376],["OCELOTE",461],["OCOA",15],["OLINI",431],["OPON",180],["ORIPAYA",59],["ORITO",276],["OROPENDOLA",181],["ORTEGA",182],["OSO PARDO",444],["PACANDE",183],["PALAGUA",184],["PALAGUA B",369],["PALERMO",185],["PALERMO-SANTA CLARA",510],["PALMARITO",186],["PALMER",232],["PALOGRANDE",187],["PAMPLONA",32],["PANDERETA",301],["PARAVARE",188],["PAUTO",79],["PAUTO SUR",497],["PAYOA",80],["PAYOA WEST",371],["PECARI",446],["PEDERNALITO",189],["PEÑAS BLANCAS",190],["PEÑAS BLANCAS CLUSTER 6N",518],["PEREIRA",4],["PIJAO",191],["PINTADO",462],["PIRITO",192],["PK8 CUPIAGUA",259],["PLANTA APIAY",519],["PLANTA BIOGAS SAN FERNANDO",472],["PLANTA CAPACHOS",520],["PLANTA COMPRESORA EL CENTRO",521],["PLANTA COMPRESORA LISAMA",522],["PLANTA CUPIAGUA",523],["PLANTA CUSIANA",524],["PLANTA DE GAS DINA",525],["PLANTA DE GAS PAYOA",526],["PLANTA FLOREÑA",527],["PLANTA GAS PROVINCIA",528],["PLANTA GIBRALTAR",529],["PLANTA MONAL",530],["PLANTA ORIPAYA",531],["PLANTA SARDINATA",532],["PLAYA ROJA",83],["POPAYAN",25],["POTRILLO",193],["PRADERA",24],["PROMIGAS_E",438],["PROVINCIA",57],["PTE SOGAMOSO R",325],["PTO WILCHES R",323],["PUENTE DOCTOR - RAMAL",384],["PULI",86],["PURIFICACION",194],["QUERUBIN",195],["QUILILI",277],["QUILLACINGA",196],["QUIMBAYA",197],["QUINDE",198],["QURIYANA",278],["RAMALES AISLADOS_F",52],["RAMALES AISLADOS_I",51],["RAMIRIQUI",199],["RANCHO HERMOSO",91],["RECETOR WEST",428],["REDONDO",200],["REDONDO ESTE",432],["REMACHE NORTE",402],["REMACHE SUR",201],["REX",202],["REX NE",424],["RICAURTE",20],["RIO CEIBAS",203],["RIO OPIA",204],["RIO SALDAÑA",389],["RIO ZULIA",205],["RIOHACHA",78],["ROSE",447],["RUMBA",400],["SABANA_F",50],["SABANA_I",49],["SALTADOR",511],["SAN ANTONIO",279],["SAN FRANCISCO",206],["SAN MARCOS",488],["SAN PABLO R",324],["SAN ROQUE",377],["SANTA BEATRIZ 01",491],["SANTA CLARA",58],["SANTA LUCIA",207],["SANTIAGO",208],["SANTO DOMINGO",64],["SANTO DOMINGO CENTRO",390],["SANTO DOMINGO NORTE",372],["SARDINAS",209],["SARDINATA",26],["SAXOFÓN",441],["SAXOFÓN CIÉNAGA DE ORO",477],["SAXOFÓN PORQUERO",478],["SEBASTOPOL",36],["SERAFIN",81],["SIKU",487],["SINCELEJO",44],["SINU-9",495],["SIRENAS",210],["SPEC",244],["SUCIO",280],["SUCUMBIOS",281],["TANE/CACOTA",31],["TAROTARO",211],["TECA",469],["TELLO",213],["TEMPRANILLO",90],["TEMPRANILLO NORTE",373],["TENAY",60],["TERECAY",214],["TESORO",282],["TIBU",215],["TIERRA BLANCA",216],["TIGANA",485],["TILO",217],["TILODIRAN",512],["TISQUIRAMA",382],["TOCARIA",218],["TOLDADO",219],["TONINA",470],["TOPOSI",304],["TOQUI TOQUI",61],["TORITOS",482],["TORONJA",261],["TORONJA CIÉNAGA DE ORO",479],["TORONJA PORQUERO",480],["TOROS",220],["TOROYACO",221],["TOTARE",430],["TOY",222],["TROMBÓN",248],["TUA",225],["TUCURINCA",88],["UNDERRIVER",392],["UNIDAD FLOTANTE DE ALMACENAMIENTO Y REGASIFICACIÓN (FSRU)",256],["USME",14],["VASCONIA",2],["VELASQUEZ",393],["VIGIA",227],["VIGIA SUR",415],["VIREO",228],["VONU",418],["YAGUARA",229],["YAGUAZO",374],["YAMU",230],["YARIGUI-CANTAGALLO",92],["YATAY",299],["YOPAL",17],["YUMBO/CALI",35],["YURILLA",283],["ZORZAL",483]];

      // Operadores SEGAS para la opción Otros · [código operador, razón social] (tabla que dio el usuario).
      // Algunas empresas tienen varios códigos (ECOPETROL, EPM, Celsia...): en la lista sale cada uno con su código.
      const SEGCANT_COMPRADORES = [[234264,"A&A ENERGY SAS ESP"],[234623,"AGCOM ENERGIAS SAS ESP"],[234522,"Aguas Nacionales EPM S.A. E.S.P."],[234433,"AIR LIQUIDE COLOMBIA ZONA FRANCA SAS"],[234524,"Ajover Darnel SAS"],[234542,"ALAMBRES Y MALLAS S.A.S"],[181,"Alcanos de Colombia S.A. E.S.P."],[255,"ALFACER DEL CARIBE S.A"],[253,"ALFAGRES S.A"],[234340,"ALIANZA JV&D S.A.S"],[234393,"ALIMENTOS CARNICOS S.A.S."],[234462,"ALIMENTOS CONCENTRADOS DEL CARIBE S.A."],[234491,"ALPINA PRODUCTOS ALIMENTICIOS S.A."],[221,"Aluminio Nacional S.A."],[234718,"AMAZONICA LNG S.A.S. E.S.P."],[234379,"AMERICANA DE COMBUSTIBLES S.A.S"],[234539,"AMTEX S.A.S."],[234576,"ANDERCOL INTERNATIONAL SAS"],[234578,"ANHIDRIDOS Y DERIVADOS DE COLOMBIA S.A.S."],[234535,"ARTEXTIL S.A.S"],[234403,"ASOCIACION DE MINEROS DE SUCRE"],[234312,"ATINKANA S.A.S E.S.P"],[234349,"Baterias Willard S.A."],[234488,"BIOCOMBUSTIBLES SOSTENIBLES DEL CARIBE S.A."],[234495,"BITROIL SAS"],[234496,"C.I. FARMACAPSULAS S.A."],[234486,"C.I. SIGRA S.A."],[234742,"C.O.L. SERVICES INGENIERIA S.A.S. E.S.P."],[234374,"CABOT COLOMBIANA S.A."],[111442,"CALAMARI LNG S.A E.S.P"],[234520,"CARBOQUIMICA S.A.S."],[234463,"CARTON DE COLOMBIA S.A"],[234592,"CARTONES AMERICA S.A. CAME"],[234489,"CARVAJAL EMPAQUES S.A"],[260,"CARVAJAL PULPA Y PAPEL S.A."],[234281,"Celsia Colombia S.A. E.S.P."],[234238,"Celsia Colombia S.A. E.S.P."],[234283,"Celsia Colombia S.A. E.S.P."],[212,"CEMEX COLOMBIA SA"],[374,"CENIT TRANSPORTE Y LOGISTICA DE HIDROCARBUROS"],[234323,"Central Termoelectrica El Morro 2 S.A.S. E.S.P."],[387,"Central Termoelectrica El Morro 2 S.A.S. E.S.P."],[234711,"CENTRALES ENERGÉTICAS SAS ESP"],[234313,"CEPSA COLOMBIA S.A."],[234269,"CEPSA COLOMBIA S.A."],[234613,"CIAZ S.A.S. E.S.P."],[234672,"CIAZ S.A.S. E.S.P."],[234712,"CLEANENERGY RESOURCES SAS"],[234573,"CNC DEL MAR SAS ESP"],[774,"CNE OIL & GAS SAS"],[234661,"CNEOG COLOMBIA SUCURSAL COLOMBIA"],[234624,"COESCO COLOMBIA SAS"],[216,"COGASEN SAS ESP"],[71,"COINOGAS S.A. E.S.P."],[234762,"COINOGAS S.A. E.S.P."],[234643,"COLGAS S.A. E.S.P"],[234743,"COLOMBIA ENERGY DEVELOPMENT CO"],[234605,"Colombian Energy Group SAS ESP"],[388,"COLOMBIANA DE GAS VEHICULAR SA"],[234371,"COLOMBIANA DE MOLDEADOS S.A.S. COMOLSA"],[234381,"COLOMBIANA KIMBERLY COLPAPEL S.A."],[234549,"COMBUSTIBLE UNION GOMEZ S.A.S."],[234436,"COMBUSTIBLES PALMAR SAS"],[234559,"COMBUSTIBLES PARMALAT S.A.S."],[234260,"Combustibles Unigas SAS"],[377,"COMBUSTIBLES Y GASES S.A."],[234685,"COMERCIALIZADORA CENTRO ORIENTE S.A. E.S.P"],[234351,"COMERCIALIZADORA DE BIENES Y SERVICIOS CB&S S.A."],[234653,"COMERCIALIZADORA DE COMBUSTIBLE ENERGIA Y GAS SAS ESP - BIOENERGAS SAS ESP"],[234482,"COMERCIALIZADORA DE COMBUSTIBLES Y GASES DEL CARIBE S.A.S."],[234413,"Comercializadora Internacional Productos Autoadhesivos Arclad S.A."],[234471,"COMESTIBLES ITALO S.A."],[234515,"COMESTIBLES RICOS SA"],[234392,"Compañía Colombiana de Cerámica S.A.S"],[234239,"COMPAÑÍA COMERCIALIZADORA DE RECURSOS ENERGÉTICOS E.S.P. S.A.S."],[234346,"COMPAÑIA DE INVERSIONES INTERNACIONAL SAS"],[285,"COMPAÑÍA IBEROAMERICANA DE PLASTICOS S.A.S. IBERPLAST"],[234384,"COMPAÑIA INTERNACIONAL DE ALIMENTOS SAS"],[234642,"COMPENSAR - CAJA DE COMPENSACION FAMILIAR"],[234530,"CONGELADOS AGRICOLAS SA"],[234350,"CONTINENTAL PAPER S.A."],[234523,"COOPERATIVA DE TRANSPORTADORES DEL HUILA LIMITADA"],[234555,"COPEC S.A.S."],[234358,"CORAL GAS LTDA."],[234389,"Corona Industrial S.A.S"],[234575,"CORPACERO S.A.S."],[234468,"CORRUGADOS DE COLOMBIA S.A.S."],[276,"Cristar S.A.S"],[234513,"CSP TUBO360 LTDA."],[234568,"DAMPA SA GRUPO EMPRESARIAL"],[234739,"DESARROLLADORA OLEUM SUCURSAL COLOMBIA"],[247,"Diaco S.A."],[234361,"DIALOGAR S. A."],[234676,"Disticon SAS ESP"],[234733,"DISTRACOM SA"],[234521,"DISTRIBUIDORA MUNDIAL DE COMBUSTIBLE SAS"],[234536,"DISTRIBUIDORA PRODUCTOS Y COMBUSTIBLES LTDA"],[234565,"DISTRIMETANO DE COLOMBIA LTDA"],[234464,"Dow química de Colombia S.A."],[234525,"DRUMMOND LTD"],[234741,"DUCK ENERGY SAS ESP"],[232,"e2 Energía Eficiente S.A. E.S.P."],[784,"ECOPETROL S.A."],[233,"ECOPETROL S.A."],[234,"ECOPETROL S.A."],[234564,"EDS EL PARQUE S.A.S"],[234364,"EDS SANTA ANA DE BRITALIA SAS"],[272,"EFIGAS GAS NATURAL S.A E.S.P"],[234425,"EMA HOLDINGS S.A.S."],[234376,"EMPACOR S.A."],[234498,"EMPAQUES INDUSTRIALES DE COLOMBIA S.A.S."],[234717,"EMPRESA COMUNITARIA DE ACUEDUCTO ALCANTARILLADO Y ASEO DE SARAVENA E.S.P"],[280,"EMPRESA DE ENERGÍA DE CASANARE ENERCA S.A E.S.P."],[234635,"EMPRESA ESTATAL DE ENERGIA SAS ESP"],[248,"Empresa Integral de Servicios OP&S CONSTRUCCIONES S.A. E.S.P."],[222,"Empresa Metalmecánica de Aluminio S.A."],[234646,"EMPRESA MUNICIPAL DE SERVICIOS PÚBLICOS DE OROCUE S.A. E.S.P."],[234744,"EMPRESA MUNICIPAL DE SERVICIOS PÚBLICOS DE PUERTO PARRA EMSEPAR E.S.P. S.A."],[234280,"EMPRESA PETROLERA - EMPETROL S.A.S. E.S.P."],[252,"Empresas Públicas de Medellín E.S.P"],[274,"Empresas Públicas de Medellín E.S.P"],[234688,"Empresas Públicas de Medellín E.S.P"],[234738,"Empresas Públicas de Medellín E.S.P"],[234276,"ENEFENCO SAS ESP"],[215,"ENEL COLOMBIA S.A. E.S.P."],[262,"ENERCER S. A. E. S. P"],[221110,"Energy for the Caribbean S.A.S. E.S.P."],[234614,"ENERGY GAS SAS ESP"],[234298,"ENERGY TRANSITIONS S.A.S E.S.P"],[234626,"ENERGY TRANSITIONS S.A.S E.S.P"],[209,"ENFRAGEN TERMOFLORES S.A.S. E.S.P."],[208,"ENFRAGEN TERMOFLORES S.A.S. E.S.P."],[197,"ENFRAGEN TERMOVALLE S.A.S. EMPRESA DE SERVICIOS PUBLICOS"],[234339,"Enka de Colombia S.A"],[234271,"EOS ENERGY S.A.S. E.S.P."],[234719,"ESENTTIA MASTERBATCH LTDA"],[234476,"Esenttia S.A."],[234466,"ESICAR SAS"],[367,"Espigas S.A E.S.P"],[234567,"ESTACION DE SERVICIO ARAZUL LTDA"],[234459,"ESTACION DE SERVICIO AUTOMOTRIZ # 9 CENTRO"],[234487,"ESTACION DE SERVICIO DON JOSE SAS"],[234607,"ESTACION DE SERVICIO GNV MI ISLA S.A.S."],[234516,"ESTACION DE SERVICIO LA LLANERITA S.A.S"],[234509,"ESTACION DE SERVICIO LLANTA BAJA S EN C"],[234633,"ETERNAL SAS ESP"],[234507,"ETERNIT COLOMBIANA S.A."],[234367,"ETEX COLOMBIA S.A."],[234285,"EUROCERAMICA S.A."],[234501,"EXTRA GAS DE COLOMBIA"],[234689,"Extractora Verde del Casanare"],[234461,"Fabricato S.A."],[234365,"FERRO COLOMBIA SAS"],[373,"FERTILIZANTES COLOMBIANOS S.A. FERTICOL"],[234366,"FIBERGLASS COLOMBIA S.A."],[234385,"FILMTEX SAS"],[180,"FRONTERA ENERGY COLOMBIA CORP SUCURSAL COLOMBIA"],[480,"FRONTERA ENERGY COLOMBIA CORP SUCURSAL COLOMBIA"],[234347,"GARRIDO Y TORRES SAS"],[234750,"GAS 365 SAS ESP"],[234467,"GAS CENTRAL DE LA SABANA S. A."],[234511,"GAS COMPRIMIDO DE COLOMBIA S.A."],[234666,"GAS HUB S.A.S. E.S.P."],[393,"GAS NATURAL COMPRIMIDO DE COLOMBIA S.A."],[196,"GAS NATURAL CUNDIBOYACENSE S.A ESP"],[279,"GAS NATURAL DEL CESAR S.A. ESP"],[234667,"GAS TRADERS S.A.S. E.S.P."],[234406,"GAS VEHICULAR COMPRIMIDO DE COLOMBIA SAS"],[231,"GASEOSAS COLOMBIANAS SAS"],[245,"GASEOSAS LUX S.A"],[234299,"GASES ANDINOS DE COLOMBIA GASACOL SAS ESP"],[382,"Gases de La Guajira S.A. E.S.P."],[151,"GASES DE OCCIDENTE SA ESP"],[234714,"GASES DE OCCIDENTE SA ESP"],[202,"GASES DEL CARIBE S.A., EMPRESA DE SERVICIOS PÚBLICOS"],[240,"Gases del Cusiana S.A.S Empresa de Servicios Públicos BIC"],[234625,"GASES DEL FUTURO SAS E.S.P."],[275,"Gases del Llano S.A. Empresa de Servicios Públicos BIC"],[270,"GASES DEL ORIENTE S.A. EMPRESA DE SERVICIOS PÚBLICOS DOMICILIARIOS"],[234288,"GASES DEL SUR DE SANTANDER S.A E.S.P"],[195,"GASORIENTE S.A ESP"],[234563,"GAVIRIA UPEGUI Y CIA S.A.S."],[234645,"GAXI E.S.P S.A.S"],[234729,"GAXI E.S.P S.A.S"],[234664,"GENERADORA TERMOCENTRO S.A.S. E.S.P."],[237,"GENERADORA Y COMERCIALIZADORA DE ENERGÍA DEL CARIBE S.A E.S.P"],[238,"GENERADORA Y COMERCIALIZADORA DE ENERGÍA DEL CARIBE S.A E.S.P"],[390,"GENERARCO S.A.S E.S.P"],[234259,"GENERSA SAS ESP"],[234735,"GENSER POWER SAS ESP"],[234620,"GEOPARK COLOMBIA SAS"],[234697,"GH4 S.A.S. E.S.P."],[234698,"GH4 S.A.S. E.S.P."],[234310,"GIGAS ENERGY SAS ESP"],[234316,"GLOBAL GAS DEL CARIBE S.A.S E.S.P"],[234686,"GLOBAL REDES & OBRAS S.A.S. ESP"],[234278,"GMC COMERCIALIZADORA GAS S.A.S. E.S.P."],[257,"GNI GAS NATURAL INDUSTRIAL DE COLOMBIA S.A.S. ESP"],[234383,"Goodyear de Colombia SA"],[234317,"GRAN TIERRA ENERGY COLOMBIA, LLC SUCURSAL"],[234706,"GRAN TIERRA ENERGY COLOMBIA, LLC SUCURSAL"],[234550,"GREIF COLOMBIA S.A.S."],[203,"Groupe Seb Colombia S.A"],[234533,"Grupo de Empresarios de Combustibles S.A."],[234409,"GRUPO ENERGETICO BYG LTDA"],[234262,"GRUPO ENERGÉTICO DE LAS AMÉRICAS S.A.S. E.S.P."],[234655,"GRUPO ENERGETICO SA ESP"],[234500,"GRUPO MUÑOZ RODRIGUEZ SAS"],[234354,"GYPLAC SA"],[481,"HEGA S.A. E.S.P"],[234713,"HEMERGAS SAS ESP"],[234308,"HIDROCARBUROS DEL CASANARE S.A.S. - HIDROCASANARE S.A.S."],[234320,"HIDROCARBUROS TRIPLE A SAS ESP"],[234473,"HL OPERADORES S.A.S"],[263,"Hocol S.A."],[482,"Hocol S.A."],[234668,"HOLYGAS S.A.S. E.S.P."],[234548,"IBAGASES SAS"],[234531,"IFO PROCESOS S.A.S."],[234456,"INCOLBEST S A"],[234375,"INDUSTRIA COLOMBIANA DE CAFÉ S.A.S."],[234641,"Industria de Electrodomésticos S.A.S. - INDUSEL S.A.S."],[234373,"INDUSTRIA NACIONAL DE GASEOSAS S.A."],[234453,"INDUSTRIAS LA VICTORIA S.A.S"],[234421,"INDUSTRIAS METÁLICAS ASOCIADAS IMAL S.A."],[234720,"INFRAESTRUCTURA ESTRATEGICA S.A.S. E.S.P."],[234305,"INGENIERIA CONGAS SAS"],[234746,"INGENIERIA CONGAS SAS"],[268,"INGENIERIA Y SERVICIOS SA ESP"],[234474,"Ingredion Colombia S.A."],[234679,"INSTELECT CONSTRUCCIONES SAS ESP"],[234460,"INTERNATIONAL FUELS SANTA MARTA"],[234660,"INTERNATIONAL OIL GAS S.A ESP"],[234306,"INTERNATIONAL OIL GAS S.A ESP"],[234318,"INTEROIL COLOMBIA EXPLORATION AND PRODUCTION"],[234656,"INVERCOLPW SAS ESP"],[234747,"INVERSALDAÑA S.A.S."],[234532,"INVERSIONES CASCABEL S.A.S."],[234475,"INVERSIONES COMBGAS S.A.S."],[234526,"INVERSIONES DIAMANTINO S.A.S"],[234594,"INVERSIONES FLÓREZ COMBUSTIBLES S.A.S."],[234391,"INVERSIONES GOMEZ MONTAÑEZ SAS"],[234451,"INVERSIONES JAVAL &COMPAÑÍA S.A.S"],[234589,"INVERSIONES JOSE PAVA TOSCANO & CIA S EN C"],[234382,"INVERSIONES RENGIFO ROJAS SAS"],[234342,"Inversiones Silverado SAS"],[234572,"INVERSIONES SUTAGAO S.A."],[234593,"INVERSIONES Y ASESORIAS DE TRANSPORTES ANDINO S.A."],[396,"JACINTO TORRES ARIAS"],[234449,"JADESI SAS"],[234424,"KANGUPOR SAS"],[234557,"KELLOGG DE COLOMBIA S.A."],[234677,"KEOPS Y ASOCIADOS SAS ESP"],[234416,"KNAUF DE COLOMBIA S.A.S."],[234439,"KREAR INVERSIONES SAS"],[152,"KRONOS ENERGY S.A.S E.S.P"],[234566,"LADRILLERA BARRANQUILLA LTDA"],[234415,"LAMITECH S.A.S"],[223,"LEWIS ENERGY COLOMBIA INC"],[234300,"LEWIS ENERGY COLOMBIA INC"],[234477,"Lhoist Colombia SAS"],[234484,"Lloreda S.A."],[234277,"LOGÍSTICA DE GAS DOMICILIARIO S.A.S. E.S.P."],[234612,"LUMINA ENERGY S.A.S. E.S.P."],[277,"MAC-JOHNSON CONTROLS COLOMBIA, S.A.S."],[192,"Madigas Ingenieros S.A E.S.P"],[782,"MANSAROVAR ENERGY COLOMBIA LTD"],[234756,"MANSAROVAR ENERGY COLOMBIA LTD"],[234610,"MANTILLA & ROJAS S.A.S."],[234372,"MANUFACTURAS ELIOT SAS"],[234357,"MANUFACTURAS SILICEAS SAS"],[234502,"MARIA ARNEDIS LOAIZA MARTINEZ"],[234651,"MARIA CONCHITA GAS SAS ESP"],[234727,"MARIA CONCHITA GAS SAS ESP"],[234538,"MARIA ESPERANZA HERNANDEZ OSPINA"],[234652,"MARYGAS S.A.S. E.S.P."],[234759,"MAUREL & PROM COLOMBIA B.V."],[234621,"MAXENERGETICOS SAS ESP"],[234519,"MAXIGAS SAS"],[217,"MC2 SOCIEDAD POR ACCIONES SIMPLIFICADA EMPRESA DE SERVICIOS PÚBLICOS"],[234631,"MEGAS SAS ESP"],[175,"METROGAS DE COLOMBIA S.A. E.S.P."],[234469,"MEXICHEM RESINAS COLOMBIA S.A.S"],[234644,"MKMS ENERJI SUCURSAL COLOMBIA"],[234543,"MOVILGAS LTDA"],[234704,"MOVILLGAS SAS E.S.P."],[234579,"MULTIFONDOS SAIEH S.A.S."],[234386,"MULTISERVICIOS PANAMERICANA S.A.S."],[234648,"NACIONAL DE SERVICIOS PÚBLICOS DOMICILIARIOS SA ESP"],[234609,"NELSON MANTILLA ARIZA S.A.S."],[234760,"NEO ENERGY SAS ESP"],[234234,"NEOGAS COLOMBIA"],[651,"Nikoil Energy Corp Suc Colombia"],[234692,"NITRO ENERGY COLOMBIA S.A.S ESP"],[234680,"NITRO ENERGY COLOMBIA S.A.S ESP"],[234442,"NUTRESOL S.A.S."],[234412,"NUTRIUM SAS"],[234494,"OCEANOS S.A."],[234394,"OIL RECOVERY SISTEMS CO SA"],[234490,"OKIANUS ZONA FRANCA S.A.S."],[256,"Oleoducto Central S.A"],[234690,"Olympo Colombia S.A.S"],[85975,"OPERACIÓN ENERGIA Y GAS S.A.S. ESP"],[234721,"OPERACIÓN ENERGIA Y GAS S.A.S. ESP"],[234687,"ORF SA"],[254,"ORGANIZACIÓN TERPEL S.A"],[234506,"ORONEGRO INVERSIONES SAS"],[234417,"OTROGAS S.A.S."],[234419,"PANELTEC S.A.S"],[234380,"PAPELES DEL CAUCA S.A."],[234344,"PAPELES NACIONALES S.A."],[234388,"PAPELES Y CARTONES SA-PAPELSA"],[234445,"PAPIROS PARK 2 SAS"],[234301,"PAREX RESOURCES (COLOMBIA) AG SUCURSAL"],[234604,"PAREX RESOURCES (COLOMBIA) AG SUCURSAL"],[234360,"Pavimentar S.A"],[234396,"PELDAR S.A."],[234431,"Pepsico Alimentos Colombia LTDA"],[375,"Perenco Colombia Limited"],[376,"Perenco Oil And Gas Colombia Limited"],[234619,"PERMODA LTDA"],[234749,"Petrobras International Braspetro B.V. - Sucursal Colombia"],[251,"PETROLEOS SUDAMERICANOS SUCURSAL COLOMBIA"],[25712,"PETROLEUM BLENDING INTERNATIONAL SAS EMPRESA DE SERVICIOS PÚBLICOS E.S.P."],[182,"PETROMIL GAS S.A.S. E.S.P."],[42999,"PETROMIL GAS S.A.S. E.S.P."],[392,"PETROSANTANDER (COLOMBIA) GMBH"],[234273,"PETROSOUTH ENERGY CORPORATION SUCURSAL COLOMBIA"],[234368,"PLASTIQUIMICA SAS"],[249,"PLEXA SAS ESP"],[234556,"PLUS OIL S. A."],[369,"POSTOBON S.A."],[234369,"PRIMADERA SAS"],[234527,"PRIMER TAX S.A"],[234443,"Procesadora de Leches - Proleche S.A."],[234551,"Procter & Gamble Colombia Ltda"],[234400,"PRODUCTORA DE ALAMBRES COLOMBIANOS PROALCO S.A.S."],[234574,"PRODUCTOS ALIMENTICIOS DORIA S.A.S."],[261,"PRODUCTOS FAMILIA S.A"],[234399,"PRODUCTOS QUIMICOS PANAMERICANOS S A"],[218,"Proeléctrica S.A.S. E.S.P."],[286,"PROMESA S.A. E.S.P"],[213,"PROMIGAS S.A. E.S.P."],[234629,"PROMIGAS S.A. E.S.P."],[193,"PROMIORIENTE S.A. E.S.P"],[234682,"PROMIORIENTE S.A. E.S.P"],[214,"PROMOTORA DE GASES DEL SUR S.A. E.S.P."],[225,"Promotora de servicios públicos S.A E.S.P. Proviservicios S.A E.S.P"],[234404,"PROQUINAL SAS"],[234561,"PROTISA COLOMBIA S.A."],[234348,"QBCO S.A.S."],[234408,"QUINTERO CARRASCAL YASSER"],[234282,"REDEGAS DOMICILIARIO SA ESP"],[273,"REFINERIA DE CARTAGENA S.A.S."],[234588,"RENAULT Sociedad de Fabricación de Automotores S.A.S"],[234402,"RESORTES HERCULES S.A."],[234438,"RIVERA BRAVA S.A.S."],[234289,"ROTOPLAST S.A.S."],[234428,"Ruffieux y Cia S en C"],[234435,"Sagaz de Colombia S.A.S"],[402,"SAINT-AUBIN INTERNATIONAL SAS"],[234700,"SAN FRANCISCO INVESTMENTS SAS"],[234678,"SANTA FE ENERGY ZOMAC S.A.S. E.S.P."],[234671,"SANTA FE ENERGY ZOMAC S.A.S. E.S.P."],[234362,"SANTA MARTA ESTACION DE SERVICIO SAS"],[185,"Seatech International inc"],[234529,"Sempertex de Colombia S.A"],[234287,"SENCO COLOMBIANA S.A.S"],[234630,"SERVICIOS PARA TRANSFORMACIÓN DE ENERGÍA STREN SAS"],[384,"SERVICIOS PÚBLICOS INGENIERÍA Y GAS S.A. ESP - SERVINGAS S.A. ESP"],[281,"SERVICIOS PÚBLICOS Y GAS S.A. E.S.P."],[234472,"SIDERURGICA DEL OCCIDENTE SAS"],[400,"SIERRACOL ENERGY ANDINA LLC"],[234398,"SIGUR SAS"],[111443,"SIMER COLOMBIA SAS ESP"],[781,"SINERGAS S.AS. E.S.P."],[234545,"Soberana S.A.S"],[234561,"SOFTYS GACHANCIPA S.A"],[234639,"SOI ENERGIA S.A.S E.S.P"],[234570,"SOLLA S.A."],[234244,"South32 Energy S.A.S. E.S.P."],[234654,"South32 Gas S.A.S. E.S.P"],[234728,"STANDARD ENERGY COMPANY SA"],[234587,"SUCESORES DE JOSE JESUS RESTREPO & CIA. S.A"],[234518,"SUPERLOGISTICS UIBS S.A.S."],[234709,"SURAGAS S.A.S. E.S.P."],[234725,"SURAGAS S.A.S. E.S.P."],[235,"Surcolombiana de Gas S.A. ESP SURGAS S.A. ESP"],[394,"SURENERGY SAS ESP"],[395,"SURENERGY SAS ESP"],[85973,"SURPETROIL SAS"],[191,"SURTIDORA DE GASES DEL CARIBE SA ESP"],[234708,"SURTIDORA DE GASES DEL CARIBE SA ESP"],[234640,"SURTIDORA DE SERVICIOS PÚBLICOS S.A. E.S.P. - SURTISEP S.A. E.S.P."],[234414,"TEAM FOODS COLOMBIA S.A."],[234510,"TENARIS TUBOCARIBE LTDA"],[234732,"TERAWATT SAS"],[234544,"TERMINAL DE GRANELES LIQUIDOS DEL CARIBE S.A.S."],[234528,"TERMINAL DE TRANSPORTES DE IBAGUE S.A."],[234669,"TERMO CARIBE SAS ESP"],[234696,"TERMO CARIBE SAS ESP"],[399,"TERMO MECHERO MORRO SAS ESP"],[234757,"TERMO MECHERO MORRO SAS ESP"],[243,"Termobarranquilla S.A E.S.P"],[242,"Termobarranquilla S.A E.S.P"],[234595,"TERMOCANDELARIA SCA ESP"],[278,"TERMOCANDELARIA SCA ESP"],[178,"TERMOEMCALI I S.A. ESP."],[177,"TERMOEMCALI I S.A. ESP."],[234702,"TERMONORTE SAS ESP"],[483,"TERMOPIEDRAS SA ESP"],[385,"Termoyopal Generación 2 SAS ESP"],[776,"Terpel Energía SAS ESP"],[234390,"TEXTILES LAFAYETTE S.A.S."],[234338,"TEXTILES MIRATEX S.A.S. EN REORGANIZACIÓN"],[234497,"TODO GAS RISARALDA S.A.S"],[234598,"Total Gas S.A"],[234715,"TPL GAS S.A.S. E.S.P."],[234716,"TPL GAS S.A.S. E.S.P."],[234602,"TRAFIGURA MARKETING COLOMBIA SAS ESP"],[211,"TRANSOCCIDENTE S.A. E.S.P."],[228,"Transportadora de Gas Internacional S.A. E.S.P. - TGI S.A. ESP"],[234650,"Transportadora de Gas Internacional S.A. E.S.P. - TGI S.A. ESP"],[205,"TRANSPORTADORA DE METANO E.S.P. S.A."],[234723,"TRANSPORTADORA DE METANO E.S.P. S.A."],[234691,"TRANSPORTADORA ELECTRICA DEL CARIBE S.A.S E.S.P"],[234737,"TRANSPORTE DE GAS COLOMBIANO S.A.S. E.S.P."],[199,"TURGAS S.A ESP"],[380,"TY Gas S.A ESP"],[234492,"UNILEVER ANDINA COLOMBIA LTDA"],[234504,"UNIPHOS COLOMBIA PLANT LIMITED"],[183,"Vanti S.A. ESP"],[234681,"VANTI SOLUCIONES SAS"],[234272,"VERA GAS S.A.S. E.S.P."],[234322,"VERANO ENERGY (SWITZERLAND) AG SUCURSAL"],[234675,"VIDAGAS POR NATURALEZA S A E S P"],[234694,"VP GAS SAS ESP"],[179,"VP INGENERGIA S.A.S. E.S.P."],[234707,"VP INGENERGIA S.A.S. E.S.P."],[409,"WATTLE PETROLEUM COMPANY S.A.S"],[219,"YARA COLOMBIA S.A."],[234615,"YAVEGAS SA ESP"],[234722,"ZONA FRANCA CENTRAL CERVECERA"],[234485,"ZONAGEN S.A.S."]];

      const SEGCANT_MESES = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];
      const SEGCANT_TEE = 40;

      // Textos de los íconos informativos (los dio el usuario, de la guía de SEGAS).
      const SEGCANT_INFO = {
        general: '<strong>Declaración de cantidades a adquirir (trimestral)</strong><p>A más tardar el <strong>quinto día hábil del trimestre estándar de negociación</strong>, los compradores del mercado primario (comercializadores, usuarios no regulados y generadores térmicos) que requieran suministro de gas natural con respaldo físico deben declarar las cantidades totales de gas natural que desean adquirir de cada punto de entrega, para cada uno de los <strong>cuarenta (40) trimestres estándar</strong> siguientes al trimestre estándar de negociación.</p><ul><li>No se pueden declarar cantidades repetidas para una misma demanda en diferentes fuentes de suministro.</li><li>Las cantidades deben incluir las de usuarios regulados y no regulados atendidos por el comprador en el mercado minorista (literal c del artículo 21 de la Resolución CREG 102 015 de 2025).</li><li>La declaración se hace cargando un archivo plano.</li></ul>',
        notas: '<strong>Notas del cargue</strong><ul><li>El archivo se carga en formato .CSV (delimitado por comas) y <strong>no debe tener títulos</strong>.</li><li>Si se carga más de un archivo dentro del día de la declaración, el sistema toma la información del último.</li><li>El horizonte de los TEE debe ir completo, sin vacíos: los TEE que no tengan cantidad se declaran en cero (0).</li><li>Solo se permiten las combinaciones de tipo de demanda, tipo de demanda esencial y categoría esencial del artículo 2.2.2.1.4 del Decreto 1073 de 2015 (hoja de combinaciones demanda esencial del libro de códigos).</li></ul>',
        trimestre: '<strong>Trimestre de negociación</strong><p>Es el trimestre estándar en el que se hace la declaración. Se declaran los 40 trimestres estándar siguientes a él.</p><p>Por defecto queda el de la fecha de hoy. La lista avanza sola con el tiempo: muestra los 8 trimestres anteriores (para rehacer una declaración pasada), el actual y los 4 siguientes.</p><p>El año de gas N va de diciembre de N-1 a noviembre de N: diciembre-febrero es el trimestre 1, marzo-mayo el 2, junio-agosto el 3 y septiembre-noviembre el 4.</p>',
        comprador: '<strong>Código operador comprador</strong><p>Código del operador que realiza la carga. Debe corresponder a comercializadores, usuarios no regulados y generadores térmicos.</p><p>GEAM: 234262 · ATK: 234312. Para otra empresa elige <strong>Otros</strong> y búscala en la lista de operadores.</p>',
        otro: '<strong>Empresa (operador SEGAS)</strong><p>Busca la empresa por su razón social o por su código y elígela en la lista: el código de operador SEGAS se pone solo. Ese código va en la columna 1 del plano (comprador) y en el nombre del archivo.</p><ul><li>Algunas empresas tienen varios códigos (por ejemplo ECOPETROL, EPM o Celsia): cada uno sale en la lista con su código; elige el que corresponda.</li><li>Si la empresa no está en el listado, escribe solo su código y se usará tal cual.</li><li>Otros tiene su propio cuadro, guardado en este navegador con la empresa elegida. Si importas un CSV con el campo vacío, se toma la empresa del archivo.</li></ul>',
        punto: '<strong>Código del punto de entrega</strong><p>Código del punto de entrega en el que se registra la información. Debe corresponder a un campo de producción o a un punto de importación.</p><p>Escribe parte del nombre (sin importar tildes) o el código y elige el punto en la lista; también puedes moverte con las flechas y tomarlo con Enter.</p>',
        demanda: '<strong>Código del tipo de demanda</strong><p>Código del tipo de usuario que se va a atender: usuario regulado (1) o usuario no regulado (2).</p>',
        esencial: '<strong>Código tipo de demanda esencial</strong><p>Código del tipo de demanda: esencial (1) o no esencial (2).</p>',
        categoria: '', // se arma con la tabla de combinaciones (segcantInfoCategoria)
        anio: '<strong>Año de gas</strong><p>Año de gas del TEE para el que se reporta la información. El año de gas N va de diciembre de N-1 a noviembre de N.</p>',
        tee: '<strong>TEE</strong><p>Trimestre estándar de ejecución en que se cumple el compromiso de la entrega de gas natural. Esta columna toma valores de 1 a 40, contados desde el trimestre siguiente al de negociación.</p>',
        cantidad: '<strong>Cantidad en MBTUD</strong><p>Cantidades totales de gas natural que se desean adquirir del punto de entrega para el periodo correspondiente, expresadas en MBTUD.</p><p>Aquí se digita una vez por línea y se repite en los 40 TEE. Si no hay cantidad, va en cero (0).</p>',
        cuadro: '<strong>Cuadro trimestral</strong><p>Una línea por punto de entrega y tipo de demanda, como la hoja CUADRO TRIM del Excel. La categoría esencial muestra todas las opciones del libro de códigos; al elegirla, el tipo de demanda y la demanda esencial se ajustan solos a una combinación válida (Industrial puede ser regulado o no regulado).</p><p>Puedes importar el CSV o el Excel del trimestre anterior para partir de esas líneas.</p>',
        resumen: '<strong>Resumen en tiempo real</strong><p>Total de MBTUD por punto de entrega y por categoría esencial, con las líneas del cuadro. Se actualiza mientras digitas.</p>',
        plano: '<strong>Archivo plano</strong><p>Hace lo de la hoja GENERADOR y la macro: cada línea del cuadro se repite en los 40 TEE con sus códigos y sale un CSV sin títulos, separado por comas.</p><p>Columnas: comprador, punto de entrega, tipo de demanda, tipo de demanda esencial, categoría esencial, año de gas, TEE y cantidad.</p>'
      };

      const segcantEstados = {GEAM:null, ATK:null, OTROS:null};
      let segcantEmpresa = 'GEAM';     // GEAM, ATK u OTROS (otra empresa con el código SEGAS digitado)
      let segcantNegociacion = null;   // {anio, trim}: año de gas y trimestre (1 a 4) de la negociación
      let segcantResultado = null;     // {texto, nombre} cuando el CSV está listo

      function segcantNorm(valor){
        return String(valor ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\s+/g, ' ').trim().toUpperCase();
      }

      const segcantPuntosPorNombre = new Map(SEGCANT_PUNTOS.map(([nombre, codigo])=>[segcantNorm(nombre), {nombre, codigo}]));
      const segcantPuntosPorCodigo = new Map(SEGCANT_PUNTOS.map(([nombre, codigo])=>[codigo, {nombre, codigo}]));

      function segcantPunto(texto){
        return segcantPuntosPorNombre.get(segcantNorm(texto)) || null;
      }

      function segcantCombo(demanda, esencial, categoria){
        return SEGCANT_COMBINACIONES.find(c=>c.demanda === demanda && c.esencial === esencial && c.categoria === categoria) || null;
      }

      // Texto de las listas tal como venga (mayúsculas, tildes, saltos de línea del Excel) -> valor de la lista.
      function segcantCanonico(lista, texto){
        const clave = segcantNorm(texto);
        return lista.find(v=>segcantNorm(v) === clave) || '';
      }

      // Solo enteros: "6.250" o "6250" -> 6250. Vacío -> null.
      function segcantNumero(valor){
        const digitos = String(valor ?? '').replace(/\D/g, '');
        return digitos ? Number(digitos) : null;
      }

      function segcantMiles(n){
        return Number(n || 0).toLocaleString('es-CO');
      }

      /* ---------- Trimestres estándar y año de gas ---------- */

      function segcantTrimestreDe(fecha){
        const mes = fecha.getMonth() + 1, anio = fecha.getFullYear();
        if(mes === 12) return {anio:anio + 1, trim:1};
        if(mes <= 2) return {anio, trim:1};
        return {anio, trim: mes <= 5 ? 2 : mes <= 8 ? 3 : 4};
      }

      function segcantMover(t, n){
        const i = t.anio * 4 + (t.trim - 1) + n;
        return {anio:Math.floor(i / 4), trim:(i % 4) + 1};
      }

      function segcantMeses(t){
        return {
          desde:{mes:[12, 3, 6, 9][t.trim - 1], anio:t.trim === 1 ? t.anio - 1 : t.anio},
          hasta:{mes:[2, 5, 8, 11][t.trim - 1], anio:t.anio}
        };
      }

      function segcantTextoMes(m){ return `${SEGCANT_MESES[m.mes - 1]} ${m.anio}`; }

      function segcantTextoTrimestre(t){
        const m = segcantMeses(t);
        return `${segcantTextoMes(m.desde)} – ${segcantTextoMes(m.hasta)}`;
      }

      // TEE 1 a 40: los trimestres siguientes al de negociación, con su año de gas.
      function segcantHorizonte(){
        return Array.from({length:SEGCANT_TEE}, (_, i)=>({tee:i + 1, ...segcantMover(segcantNegociacion, i + 1)}));
      }

      /* ---------- Estado (se guarda en el navegador por empresa) ---------- */

      function segcantLineaVacia(base){
        return {punto:'', demanda:base ? base.demanda : 'No Regulado', esencial:base ? base.esencial : 'No Esencial', categoria:base ? base.categoria : 'Industrial', cantidad:''};
      }

      function segcantEstado(){
        const emp = segcantEmpresa;
        if(!segcantEstados[emp]){
          try{ segcantEstados[emp] = JSON.parse(localStorage.getItem('segas_cantidades_' + emp) || 'null'); }catch(e){}
          if(!segcantEstados[emp] || !Array.isArray(segcantEstados[emp].lineas)) segcantEstados[emp] = {lineas:[]};
          if(!segcantEstados[emp].lineas.length) segcantEstados[emp].lineas.push(segcantLineaVacia());
          if(emp === 'OTROS'){
            segcantEstados[emp].codigo = String(segcantEstados[emp].codigo || '').replace(/\D/g, '');
            segcantEstados[emp].nombre = String(segcantEstados[emp].nombre || '');
          }
        }
        return segcantEstados[emp];
      }

      function segcantGuardar(){
        try{ localStorage.setItem('segas_cantidades_' + segcantEmpresa, JSON.stringify(segcantEstados[segcantEmpresa])); }catch(e){}
      }

      // Código del comprador (columna 1 del plano): el fijo de GEAM y ATK, o el digitado en Otros ('' si falta).
      function segcantOperador(){
        return segcantEmpresa === 'OTROS' ? segcantEstado().codigo : SEGCANT_OPERADOR[segcantEmpresa];
      }

      // Cómo se nombra al comprador en títulos y mensajes.
      function segcantNombreComprador(){
        if(segcantEmpresa !== 'OTROS') return segcantEmpresa;
        const {codigo, nombre} = segcantEstado();
        return nombre || (codigo ? `comprador ${codigo}` : 'otro comprador');
      }

      // Aviso bajo el campo de la empresa en Otros.
      function segcantAvisoCodigo(){
        const {codigo, nombre} = segcantEstado();
        if(!codigo) return 'Elige la empresa en la lista para poder generar el archivo.';
        const propia = Object.keys(SEGCANT_OPERADOR).find(e=>SEGCANT_OPERADOR[e] === codigo);
        if(propia) return `Ese es el código de ${propia}: puedes usar la opción ${propia}.`;
        return nombre ? '' : 'Ese código no está en el listado de operadores; se usará tal cual.';
      }

      /* ---------- Empresa de la opción Otros (listado de operadores SEGAS) ---------- */

      const segcantCompradoresBusqueda = SEGCANT_COMPRADORES.map(([codigo, nombre])=>({codigo:String(codigo), nombre, clave:segcantNorm(nombre)}));

      function segcantCompradorActual(){
        const {codigo, nombre} = segcantEstado();
        return codigo ? segcantCompradoresBusqueda.find(c=>c.codigo === codigo && c.nombre === nombre) || null : null;
      }

      // Texto del campo -> empresa del listado: la ya elegida, la única con ese nombre o la del código escrito.
      function segcantCompradorExacto(texto){
        const q = segcantNorm(texto);
        if(!q) return null;
        const actual = segcantCompradorActual();
        if(actual && (actual.clave === q || actual.codigo === q)) return actual;
        const porNombre = segcantCompradoresBusqueda.filter(c=>c.clave === q);
        if(porNombre.length === 1) return porNombre[0];
        return /^\d+$/.test(q) ? segcantCompradoresBusqueda.find(c=>c.codigo === q) || null : null;
      }

      // Campo de la empresa: nombre elegido, su código al lado y el aviso debajo.
      function segcantPintarCodigo(aviso){
        const {codigo, nombre} = segcantEstado();
        const input = document.getElementById('segcant-comprador');
        input.value = nombre || codigo;
        input.setAttribute('aria-invalid', String(!codigo));
        document.getElementById('segcant-comprador-codigo').innerHTML = codigo ? `Código <strong>${htmlEscape(codigo)}</strong>` : 'Código —';
        document.getElementById('segcant-otro-ayuda').textContent = aviso || segcantAvisoCodigo();
      }

      function segcantFijarComprador(codigo, nombre, aviso){
        const estado = segcantEstado();
        if(estado.codigo !== codigo || estado.nombre !== nombre){
          estado.codigo = codigo;
          estado.nombre = nombre;
          segcantGuardar();
        }
        segcantPintarCodigo(aviso);
        segcantPintarTrimestre();
        segcantActualizar();
      }

      // Al salir del campo: vacío borra la empresa; un nombre o código del listado la elige;
      // un código que no está en el listado se usa tal cual; otro texto se descarta y se avisa.
      function segcantResolverComprador(texto){
        const limpio = String(texto || '').trim();
        if(!limpio){ segcantFijarComprador('', ''); return; }
        const exacto = segcantCompradorExacto(limpio);
        if(exacto){ segcantFijarComprador(exacto.codigo, exacto.nombre); return; }
        if(/^\d+$/.test(limpio)){ segcantFijarComprador(limpio, ''); return; }
        const varios = segcantCompradoresBusqueda.filter(c=>c.clave === segcantNorm(limpio));
        segcantPintarCodigo(varios.length > 1
          ? `«${varios[0].nombre}» tiene varios códigos (${varios.map(c=>c.codigo).join(', ')}): elige el que corresponde en la lista.`
          : `No encontré «${limpio}» en el listado: elige la empresa en la lista o escribe solo su código.`);
      }

      /* ---------- Revisión de las líneas ---------- */

      function segcantRevisar(lineas){
        const vistas = new Map();
        return lineas.map((linea, i)=>{
          const errores = [];
          const punto = segcantPunto(linea.punto);
          const combo = segcantCombo(linea.demanda, linea.esencial, linea.categoria);
          const cantidad = segcantNumero(linea.cantidad);
          if(!String(linea.punto || '').trim()) errores.push('falta el punto de entrega');
          else if(!punto) errores.push(`el punto «${linea.punto}» no está en el listado`);
          if(!linea.demanda) errores.push('falta el tipo de demanda');
          if(!linea.esencial) errores.push('falta el tipo de demanda esencial');
          if(!linea.categoria) errores.push('falta la categoría esencial');
          else if(linea.demanda && linea.esencial && !combo) errores.push(`${linea.categoria} no se puede declarar como ${linea.demanda} · ${linea.esencial}`);
          if(cantidad === null) errores.push('falta la cantidad (si no hay, pon 0)');
          if(punto && combo){
            const clave = [punto.codigo, combo.codDemanda, combo.codEsencial, combo.codCategoria].join('|');
            if(vistas.has(clave)) errores.push(`repite la línea ${vistas.get(clave) + 1} (mismo punto y misma demanda)`);
            else vistas.set(clave, i);
          }
          const vacia = !String(linea.punto || '').trim() && cantidad === null;
          return {punto, combo, cantidad, errores:vacia ? ['está vacía: llénala o quítala con ✕'] : errores, vacia};
        });
      }

      /* ---------- Cuadro trimestral ---------- */

      function segcantOpciones(valores, actual, vacio){
        const lista = actual && !valores.includes(actual) ? [...valores, actual] : valores;
        return (vacio ? `<option value="">${vacio}</option>` : '') + lista.map(v=>`<option value="${htmlEscape(v)}"${v === actual ? ' selected' : ''}>${htmlEscape(v)}${valores.includes(v) ? '' : ' (no válida)'}</option>`).join('');
      }

      function segcantCategoriasPara(demanda, esencial){
        return SEGCANT_COMBINACIONES.filter(c=>c.demanda === demanda && c.esencial === esencial).map(c=>c.categoria);
      }

      // Todas las categorías del libro de códigos (LISTAS!A5:A14, como la lista del Excel), agrupadas en esencial y no esencial.
      function segcantOpcionesCategoria(actual){
        const grupos = SEGCANT_ESENCIALES.map(esencial=>{
          const categorias = [...new Set(SEGCANT_COMBINACIONES.filter(c=>c.esencial === esencial).map(c=>c.categoria))];
          return `<optgroup label="Demanda ${esencial.toLowerCase()}">` +
            categorias.map(c=>`<option value="${htmlEscape(c)}"${c === actual ? ' selected' : ''}>${htmlEscape(c)}</option>`).join('') + '</optgroup>';
        }).join('');
        const rara = actual && !SEGCANT_CATEGORIAS.includes(actual) ? `<option value="${htmlEscape(actual)}" selected>${htmlEscape(actual)} (no válida)</option>` : '';
        return '<option value="">Elige…</option>' + grupos + rara;
      }

      // Al elegir la categoría, el tipo de demanda y la demanda esencial quedan en una combinación válida.
      // Si la categoría admite varias (Industrial: regulado o no regulado), se respeta el tipo de demanda que ya tenía la línea.
      function segcantAjustarACategoria(linea){
        const combos = SEGCANT_COMBINACIONES.filter(c=>c.categoria === linea.categoria);
        const combo = combos.find(c=>c.demanda === linea.demanda && c.esencial === linea.esencial) || combos.find(c=>c.demanda === linea.demanda) || combos[0];
        if(!combo) return;
        linea.demanda = combo.demanda;
        linea.esencial = combo.esencial;
      }

      /* ---------- Buscador de puntos de entrega (lista propia, no la del navegador) ---------- */

      const segcantPuntosBusqueda = SEGCANT_PUNTOS.map(([nombre, codigo])=>({nombre, codigo, clave:segcantNorm(nombre)}));
      let segcantMenu = null;   // {el, input, fuente, items, activo}

      // Por código exacto primero (y, si se pide, los códigos que empiezan por lo escrito), luego los nombres
      // que empiezan por el texto y después los que lo contienen (sin importar tildes).
      function segcantBuscar(lista, texto, prefijoCodigo){
        const q = segcantNorm(texto);
        if(!q) return lista;
        const esNumero = /^\d+$/.test(q);
        const porCodigo = esNumero ? lista.filter(p=>String(p.codigo) === q) : [];
        const codigoEmpieza = esNumero && prefijoCodigo ? lista.filter(p=>!porCodigo.includes(p) && String(p.codigo).startsWith(q)) : [];
        const empiezan = [];
        const contienen = [];
        lista.forEach(p=>{
          if(porCodigo.includes(p) || codigoEmpieza.includes(p)) return;
          const pos = p.clave.indexOf(q);
          if(pos === 0) empiezan.push(p);
          else if(pos > 0) contienen.push(p);
        });
        return [...porCodigo, ...codigoEmpieza, ...empiezan, ...contienen];
      }

      // Qué lista muestra el buscador según el campo: puntos de entrega (cuadro) o empresas (Otros).
      const segcantFuentes = {
        punto: {
          lista: segcantPuntosBusqueda,
          etiqueta: 'Puntos de entrega',
          total: n=>`${n} puntos de entrega`,
          vacio: 'No hay puntos con ese nombre o código en el listado.',
          anchoMin: 340,
          buscar: texto=>segcantBuscar(segcantPuntosBusqueda, texto, false),
          exacto: texto=>segcantPunto(texto),
          elegir: (p, input)=>{
            input.value = p.nombre;
            const linea = segcantEstado().lineas[Number(input.closest('tr').dataset.i)];
            if(linea) linea.punto = p.nombre;
            segcantGuardar();
            segcantActualizar();
          }
        },
        comprador: {
          lista: segcantCompradoresBusqueda,
          etiqueta: 'Operadores SEGAS',
          total: n=>`${n} operadores SEGAS`,
          vacio: 'No hay empresas con ese nombre o código en el listado. Si la empresa no está, escribe solo su código.',
          anchoMin: 460,
          buscar: texto=>segcantBuscar(segcantCompradoresBusqueda, texto, true),
          exacto: texto=>segcantCompradorExacto(texto),
          elegir: c=>segcantFijarComprador(c.codigo, c.nombre)
        }
      };

      function segcantFuente(input){
        return input && input.id === 'segcant-comprador' ? segcantFuentes.comprador : segcantFuentes.punto;
      }

      function segcantResaltar(p, q){
        const pos = q ? p.clave.indexOf(q) : -1;
        if(pos < 0 || p.clave.length !== p.nombre.length) return htmlEscape(p.nombre);
        return htmlEscape(p.nombre.slice(0, pos)) + '<mark>' + htmlEscape(p.nombre.slice(pos, pos + q.length)) + '</mark>' + htmlEscape(p.nombre.slice(pos + q.length));
      }

      function segcantMenuIniciar(){
        const el = document.createElement('div');
        el.className = 'segcant-menu';
        el.id = 'segcant-menu-lista';
        el.setAttribute('role', 'listbox');
        el.setAttribute('aria-label', 'Puntos de entrega');
        el.hidden = true;
        document.body.appendChild(el);
        segcantMenu = {el, input:null, fuente:segcantFuentes.punto, items:[], activo:-1};
        // mousedown y no click: así el campo no pierde el foco al elegir.
        el.addEventListener('mousedown', event=>{
          event.preventDefault();
          const op = event.target.closest('[data-pos]');
          if(op) segcantMenuElegir(Number(op.dataset.pos));
        });
        el.addEventListener('mousemove', event=>{
          const op = event.target.closest('[data-pos]');
          if(op && Number(op.dataset.pos) !== segcantMenu.activo) segcantMenuActivar(Number(op.dataset.pos), false);
        });
        window.addEventListener('scroll', event=>{ if(!el.hidden && !el.contains(event.target)) segcantMenuUbicar(); }, true);
        window.addEventListener('resize', ()=>{ if(!el.hidden) segcantMenuUbicar(); });
      }

      // alEnfocar: si el campo ya tiene un valor del listado, se muestra el listado completo con ese valor marcado.
      function segcantMenuAbrir(input, alEnfocar){
        const m = segcantMenu;
        if(!m) return;
        const fuente = segcantFuente(input);
        const exacto = fuente.exacto(input.value);
        const completo = alEnfocar && exacto;
        const q = completo ? '' : segcantNorm(input.value);
        m.input = input;
        m.fuente = fuente;
        m.items = completo ? fuente.lista : fuente.buscar(input.value);
        m.activo = !m.items.length ? -1 : exacto ? Math.max(0, m.items.findIndex(p=>p.codigo === exacto.codigo && p.nombre === exacto.nombre)) : 0;
        m.el.setAttribute('aria-label', fuente.etiqueta);
        m.el.innerHTML = m.items.length
          ? `<div class="segcant-menu-cuenta">${m.items.length === fuente.lista.length ? fuente.total(m.items.length) : `${m.items.length} ${m.items.length === 1 ? 'coincidencia' : 'coincidencias'}`}</div>` +
            m.items.map((p, i)=>`<div class="segcant-menu-op" role="option" id="segcant-op-${i}" data-pos="${i}" aria-selected="false"><span>${segcantResaltar(p, q)}</span><span class="segcant-cod-mini">${p.codigo}</span></div>`).join('')
          : `<div class="segcant-menu-vacio">${fuente.vacio}</div>`;
        m.el.hidden = false;
        input.setAttribute('aria-expanded', 'true');
        segcantMenuUbicar();
        if(m.activo >= 0) segcantMenuActivar(m.activo, true);
        else input.removeAttribute('aria-activedescendant');
      }

      function segcantMenuUbicar(){
        const m = segcantMenu;
        if(!m || m.el.hidden) return;
        const input = m.input;
        if(!input || !input.isConnected){ segcantMenuCerrar(); return; }
        const r = input.getBoundingClientRect();
        if(r.bottom < 0 || r.top > window.innerHeight){ segcantMenuCerrar(); return; }
        const ancho = Math.min(Math.max(r.width, m.fuente.anchoMin), window.innerWidth - 16);
        m.el.style.width = ancho + 'px';
        m.el.style.left = Math.max(8, Math.min(r.left, window.innerWidth - ancho - 8)) + 'px';
        const abajo = window.innerHeight - r.bottom - 12;
        const arriba = r.top - 12;
        const haciaAbajo = abajo >= 220 || abajo >= arriba;
        m.el.style.maxHeight = Math.max(120, Math.min(320, haciaAbajo ? abajo : arriba)) + 'px';
        if(haciaAbajo){ m.el.style.top = (r.bottom + 4) + 'px'; m.el.style.bottom = ''; }
        else{ m.el.style.top = ''; m.el.style.bottom = (window.innerHeight - r.top + 4) + 'px'; }
      }

      function segcantMenuActivar(i, desplazar){
        const m = segcantMenu;
        if(!m.items.length) return;
        m.activo = (i + m.items.length) % m.items.length;
        m.el.querySelectorAll('.segcant-menu-op.activo').forEach(op=>{ op.classList.remove('activo'); op.setAttribute('aria-selected', 'false'); });
        const op = m.el.querySelector(`[data-pos="${m.activo}"]`);
        if(!op) return;
        op.classList.add('activo');
        op.setAttribute('aria-selected', 'true');
        if(m.input) m.input.setAttribute('aria-activedescendant', op.id);
        if(desplazar){
          const arriba = op.offsetTop - (m.el.querySelector('.segcant-menu-cuenta')?.offsetHeight || 0);
          if(arriba < m.el.scrollTop) m.el.scrollTop = arriba;
          else if(op.offsetTop + op.offsetHeight > m.el.scrollTop + m.el.clientHeight) m.el.scrollTop = op.offsetTop + op.offsetHeight - m.el.clientHeight;
        }
      }

      function segcantMenuElegir(i){
        const m = segcantMenu;
        const p = m.items[i];
        const input = m.input;
        if(!p || !input) return;
        const fuente = m.fuente;
        segcantMenuCerrar();
        fuente.elegir(p, input);
      }

      function segcantMenuCerrar(){
        const m = segcantMenu;
        if(!m) return;
        m.el.hidden = true;
        if(m.input){
          m.input.setAttribute('aria-expanded', 'false');
          m.input.removeAttribute('aria-activedescendant');
        }
        m.input = null;
      }

      function segcantMenuTeclas(event){
        const m = segcantMenu;
        const input = event.target;
        const abierto = m && !m.el.hidden && m.input === input;
        if(event.key === 'ArrowDown' || event.key === 'ArrowUp'){
          event.preventDefault();
          if(!abierto) segcantMenuAbrir(input, true);
          else segcantMenuActivar(m.activo + (event.key === 'ArrowDown' ? 1 : -1), true);
        }else if(event.key === 'Enter'){
          if(abierto && m.activo >= 0){ event.preventDefault(); segcantMenuElegir(m.activo); }
        }else if(event.key === 'Escape'){
          if(abierto){ event.preventDefault(); event.stopPropagation(); segcantMenuCerrar(); segcantActualizar(); }
        }else if(event.key === 'Tab'){
          // Con Tab se toma el valor marcado si lo escrito todavía no es uno del listado.
          if(abierto && m.activo >= 0 && input.value.trim() && !m.fuente.exacto(input.value)) segcantMenuElegir(m.activo);
        }
      }

      function segcantFilaHtml(linea, i){
        const punto = segcantPunto(linea.punto);
        return `<tr data-i="${i}">` +
          `<td class="segcant-n">${i + 1}</td>` +
          `<td><input type="text" class="segcant-punto" data-campo="punto" value="${htmlEscape(linea.punto)}" placeholder="Busca por nombre o código" autocomplete="off" spellcheck="false" role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="segcant-menu-lista" aria-label="Punto de entrega, línea ${i + 1}" /></td>` +
          `<td class="segcant-cod">${punto ? punto.codigo : '—'}</td>` +
          `<td><select data-campo="demanda" aria-label="Tipo de demanda, línea ${i + 1}">${segcantOpciones(SEGCANT_DEMANDAS, linea.demanda, 'Elige…')}</select></td>` +
          `<td><select data-campo="esencial" aria-label="Tipo de demanda esencial, línea ${i + 1}">${segcantOpciones(SEGCANT_ESENCIALES, linea.esencial, 'Elige…')}</select></td>` +
          `<td><select data-campo="categoria" aria-label="Categoría esencial, línea ${i + 1}">${segcantOpcionesCategoria(linea.categoria)}</select></td>` +
          `<td class="num"><input type="text" inputmode="numeric" class="segcant-cantidad" data-campo="cantidad" value="${htmlEscape(linea.cantidad)}" autocomplete="off" aria-label="Cantidad en MBTUD, línea ${i + 1}" /></td>` +
          `<td><button type="button" class="segcant-quitar" data-quitar="${i}" title="Quitar línea" aria-label="Quitar línea ${i + 1}">✕</button></td>` +
          '</tr>';
      }

      function segcantPintarCuadro(){
        const lineas = segcantEstado().lineas;
        segcantMenuCerrar();
        document.getElementById('segcant-cuerpo').innerHTML = lineas.map(segcantFilaHtml).join('');
        segcantActualizar();
      }

      function segcantPintarFila(i){
        const fila = document.querySelector(`#segcant-cuerpo tr[data-i="${i}"]`);
        if(fila) fila.outerHTML = segcantFilaHtml(segcantEstado().lineas[i], i);
      }

      /* ---------- Resumen por punto y categoría esencial ---------- */

      function segcantPintarResumen(lineas, revision){
        const puntos = [];
        const categorias = [];
        const celdas = new Map();
        lineas.forEach((linea, i)=>{
          const r = revision[i];
          if(!r.punto || r.cantidad === null || !linea.categoria) return;
          if(!puntos.includes(r.punto.nombre)) puntos.push(r.punto.nombre);
          if(!categorias.includes(linea.categoria)) categorias.push(linea.categoria);
          const clave = r.punto.nombre + '|' + linea.categoria;
          celdas.set(clave, (celdas.get(clave) || 0) + r.cantidad);
        });
        const contenedor = document.getElementById('segcant-resumen');
        if(!puntos.length){ contenedor.innerHTML = '<div class="muted">Todavía no hay líneas con punto, categoría y cantidad.</div>'; return; }
        categorias.sort((a, b)=>SEGCANT_CATEGORIAS.indexOf(a) - SEGCANT_CATEGORIAS.indexOf(b));
        const valor = n=>n ? segcantMiles(n) : '—';
        const totalPunto = p=>categorias.reduce((s, c)=>s + (celdas.get(p + '|' + c) || 0), 0);
        const totalCategoria = c=>puntos.reduce((s, p)=>s + (celdas.get(p + '|' + c) || 0), 0);
        const total = puntos.reduce((s, p)=>s + totalPunto(p), 0);
        const porTipo = campo=>{
          const sumas = new Map();
          lineas.forEach((linea, i)=>{
            const r = revision[i];
            if(!r.punto || r.cantidad === null || !r.combo) return;
            sumas.set(r.combo[campo], (sumas.get(r.combo[campo]) || 0) + r.cantidad);
          });
          return sumas;
        };
        const esenciales = porTipo('esencial');
        const demandas = porTipo('demanda');
        const chips = (lista, sumas)=>lista.map(v=>`<span>${htmlEscape(v)}: <strong>${segcantMiles(sumas.get(v) || 0)}</strong></span>`).join('');
        contenedor.innerHTML = '<div class="registro-totales segcant-por-tipo">' + chips(SEGCANT_ESENCIALES, esenciales) + chips(SEGCANT_DEMANDAS, demandas) + '</div>' +
          '<div class="registro-tabla-wrap"><table class="registro-tabla segcant-resumen"><thead><tr><th>Punto de entrega</th>' +
          categorias.map(c=>`<th class="num">${htmlEscape(c)}</th>`).join('') + '<th class="num">Total</th></tr></thead><tbody>' +
          puntos.map(p=>`<tr><td>${htmlEscape(p)} <span class="segcant-cod-mini">${segcantPunto(p).codigo}</span></td>` + categorias.map(c=>`<td class="num">${valor(celdas.get(p + '|' + c))}</td>`).join('') + `<td class="num"><strong>${valor(totalPunto(p))}</strong></td></tr>`).join('') +
          '</tbody><tfoot><tr><th>Total</th>' + categorias.map(c=>`<th class="num">${valor(totalCategoria(c))}</th>`).join('') + `<th class="num">${segcantMiles(total)}</th></tr></tfoot></table></div>` +
          '<div class="muted segcant-nota">MBTUD por TEE: la misma cantidad se declara en cada uno de los 40 trimestres.</div>';
      }

      /* ---------- Archivo plano (hoja GENERADOR + macro) ---------- */

      function segcantTextoCsv(lineas, revision){
        const operador = segcantOperador();
        const horizonte = segcantHorizonte();
        const filas = [];
        lineas.forEach((_, i)=>{
          const {punto, combo, cantidad} = revision[i];
          horizonte.forEach(t=>filas.push([operador, punto.codigo, combo.codDemanda, combo.codEsencial, combo.codCategoria, t.anio, t.tee, cantidad].join(',')));
        });
        return filas.join('\r\n') + '\r\n';
      }

      // GEAM_122026_... / ATK_122026_...; en Otros va el código del comprador: 234999_122026_...
      function segcantNombreArchivo(){
        const m = segcantMeses(segcantNegociacion).desde;
        const prefijo = segcantEmpresa === 'OTROS' ? segcantOperador() : segcantEmpresa;
        return `${prefijo}_${String(m.mes).padStart(2, '0')}${m.anio}_DECLARACIONCANTIDADES.csv`;
      }

      function segcantPintarTee(){
        document.getElementById('segcant-tee').innerHTML = '<div class="segcant-tee-grid">' + segcantHorizonte().map(t=>
          `<div class="segcant-tee-item"><strong>TEE ${t.tee}</strong><span>Año de gas ${t.anio} · T${t.trim}</span><span class="muted">${segcantTextoTrimestre(t)}</span></div>`).join('') + '</div>';
      }

      function segcantActualizar(){
        const lineas = segcantEstado().lineas;
        const revision = segcantRevisar(lineas);

        const todasVacias = revision.every(r=>r.vacia);
        // Mientras se escribe el punto (lista abierta) no se avisa que falta o que no está en el listado: se avisa al salir del campo.
        const filaEscrita = segcantMenu && !segcantMenu.el.hidden && segcantMenu.input ? segcantMenu.input.closest('tr') : null;
        const escribiendo = filaEscrita ? Number(filaEscrita.dataset.i) : -1;
        const deEscritura = e=>e.startsWith('el punto «') || e === 'falta el punto de entrega' || e.startsWith('está vacía');
        const visibles = revision.map((r, i)=>i === escribiendo ? r.errores.filter(e=>!deEscritura(e)) : r.errores);
        lineas.forEach((linea, i)=>{
          const fila = document.querySelector(`#segcant-cuerpo tr[data-i="${i}"]`);
          if(!fila) return;
          fila.classList.toggle('con-error', visibles[i].length > 0 && !todasVacias);
          fila.querySelector('.segcant-cod').textContent = revision[i].punto ? revision[i].punto.codigo : '—';
        });
        const total = revision.reduce((s, r)=>s + (r.cantidad || 0), 0);
        document.getElementById('segcant-total').textContent = segcantMiles(total);

        const errores = [];
        visibles.forEach((lista, i)=>{ if(lista.length) errores.push(`Línea ${i + 1}: ${lista.join('; ')}.`); });
        const avisos = [];
        const operador = segcantOperador();
        if(!operador) avisos.push(registroAviso('error', 'Elige la empresa compradora en la lista (opción Otros) para generar el archivo.'));
        if(todasVacias) avisos.push(registroAviso('info', 'Llena la primera línea (punto, tipo de demanda y cantidad) o importa el CSV o el Excel del trimestre anterior para partir de sus líneas.'));
        else if(errores.length) avisos.push(registroAviso('error', 'Corrige estas líneas para generar el archivo:', errores));
        const enCero = revision.filter(r=>r.cantidad === 0).length;
        if(enCero) avisos.push(registroAviso('info', `${enCero} ${enCero === 1 ? 'línea va' : 'líneas van'} en cero (0) en los 40 TEE.`));
        document.getElementById('segcant-avisos').innerHTML = avisos.join('');

        segcantPintarResumen(lineas, revision);

        const listo = Boolean(operador) && lineas.length > 0 && revision.every(r=>!r.errores.length);
        const nombre = segcantNombreArchivo();
        segcantResultado = listo ? {texto:segcantTextoCsv(lineas, revision), nombre} : null;
        document.getElementById('segcant-totales').innerHTML = listo
          ? `<span>Líneas: <strong>${lineas.length}</strong></span><span>Filas del CSV: <strong>${segcantMiles(lineas.length * SEGCANT_TEE)}</strong> (${lineas.length} × ${SEGCANT_TEE} TEE)</span><span>Comprador: <strong>${operador}</strong>${segcantEmpresa === 'OTROS' && segcantEstado().nombre ? ` · ${htmlEscape(segcantEstado().nombre)}` : ''}</span>`
          : `<span>${operador ? 'El archivo se arma cuando todas las líneas del cuadro estén completas y sin errores.' : 'El archivo se arma cuando elijas la empresa compradora y todas las líneas estén completas y sin errores.'}</span>`;
        document.getElementById('segcant-preview-texto').textContent = segcantResultado ? segcantResultado.texto : '—';
        document.getElementById('segcant-archivo').textContent = listo ? nombre : 'CSV';
        document.getElementById('segcant-descargar').disabled = !listo;
        document.getElementById('segcant-copiar').disabled = !listo;
      }

      /* ---------- Trimestre de negociación ---------- */

      function segcantPintarTrimestre(){
        const t = segcantNegociacion;
        const primero = segcantMover(t, 1), ultimo = segcantMover(t, SEGCANT_TEE);
        document.getElementById('segcant-horizonte').innerHTML =
          `<span>Se declaran los <strong>40 TEE</strong> de <strong>${segcantTextoMes(segcantMeses(primero).desde)}</strong> a <strong>${segcantTextoMes(segcantMeses(ultimo).hasta)}</strong></span>` +
          `<span class="muted">TEE 1 = año de gas ${primero.anio} (T${primero.trim}) · TEE 40 = año de gas ${ultimo.anio} (T${ultimo.trim})</span>`;
        document.getElementById('segcant-cuadro-titulo').textContent = `Reporte cantidades ${segcantNombreComprador()} · ${segcantTextoMes(segcantMeses(primero).desde)} – ${segcantTextoMes(segcantMeses(ultimo).hasta)}`;
        segcantPintarTee();
      }

      // La lista se arma con la fecha de hoy cada vez que se abre el portal, así que avanza sola con cada trimestre:
      // los 8 anteriores (para rehacer declaraciones pasadas), el actual (elegido por defecto) y los 4 siguientes.
      const SEGCANT_TRIM_ATRAS = 8;
      const SEGCANT_TRIM_ADELANTE = 4;

      function segcantLlenarTrimestres(){
        const hoy = segcantTrimestreDe(new Date());
        const select = document.getElementById('segcant-trimestre');
        const grupos = new Map();
        for(let n = -SEGCANT_TRIM_ATRAS; n <= SEGCANT_TRIM_ADELANTE; n++){
          const t = segcantMover(hoy, n);
          if(!grupos.has(t.anio)) grupos.set(t.anio, []);
          grupos.get(t.anio).push(`<option value="${t.anio}-${t.trim}"${n === 0 ? ' selected' : ''}>${segcantTextoTrimestre(t)} · año de gas ${t.anio}, trimestre ${t.trim}${n === 0 ? ' (actual)' : ''}</option>`);
        }
        select.innerHTML = [...grupos].map(([anio, opciones])=>`<optgroup label="Año de gas ${anio}">${opciones.join('')}</optgroup>`).join('');
        segcantNegociacion = hoy;
      }

      /* ---------- Empresa ---------- */

      function segcantElegirEmpresa(emp, enfocar){
        if(!SEGCANT_OPERADOR[emp] && emp !== 'OTROS') return;
        segcantEmpresa = emp;
        [['geam', 'GEAM'], ['atk', 'ATK'], ['otros', 'OTROS']].forEach(([id, e])=>{
          const pill = document.getElementById('segcant-pill-' + id);
          pill.classList.toggle('active', emp === e);
          pill.setAttribute('aria-pressed', String(emp === e));
        });
        const otro = emp === 'OTROS';
        document.getElementById('segcant-campo-otro').hidden = !otro;
        if(otro) segcantPintarCodigo();
        document.getElementById('segcant-importar-estado').textContent = '';
        segcantPintarTrimestre();
        segcantPintarCuadro();
        if(otro && enfocar && !segcantOperador()) document.getElementById('segcant-comprador').focus();
      }

      /* ---------- Importar el CSV o el Excel del trimestre anterior ---------- */

      // Filas del plano (8 columnas) -> líneas del cuadro: una por punto y combinación, con la cantidad del primer TEE.
      // En Otros con el código vacío se toma el del archivo (salvo que sea de GEAM o ATK); se devuelve en «codigo».
      function segcantDesdeFilasPlano(filas){
        const delArchivo = String(filas[0][0]).trim();
        const propia = Object.keys(SEGCANT_OPERADOR).find(e=>SEGCANT_OPERADOR[e] === delArchivo);
        let operador = segcantOperador();
        if(!operador){
          if(propia) throw new Error(`este archivo es de ${propia} (${delArchivo}). Cambia la empresa a ${propia} y vuelve a importarlo.`);
          operador = delArchivo;
        }
        const otros = filas.filter(f=>String(f[0]).trim() !== operador);
        if(otros.length === filas.length){
          const deLista = segcantCompradoresBusqueda.find(c=>c.codigo === delArchivo);
          const quien = propia || (deLista ? deLista.nombre : '');
          const sugerencia = propia ? ` Cambia la empresa a ${propia} y vuelve a importarlo.`
            : segcantEmpresa === 'OTROS' ? ' Elige esa empresa en la lista, o borra el campo de la empresa para tomarla del archivo.'
            : ' Si es de otra empresa, elige Otros y vuelve a importarlo.';
          throw new Error(`este archivo es del comprador ${delArchivo}${quien ? ` (${quien})` : ''}, no de ${segcantNombreComprador()} (${operador}).${sugerencia}`);
        }
        const grupos = new Map();
        const avisos = [];
        filas.forEach(f=>{
          const clave = f.slice(1, 5).map(v=>String(v).trim()).join('|');
          const cantidad = segcantNumero(f[7]);
          if(!grupos.has(clave)) grupos.set(clave, {f, cantidad, varia:false});
          else if(grupos.get(clave).cantidad !== cantidad) grupos.get(clave).varia = true;
        });
        const lineas = [...grupos.values()].map(({f, cantidad, varia})=>{
          const punto = segcantPuntosPorCodigo.get(Number(f[1]));
          const combo = SEGCANT_COMBINACIONES.find(c=>c.codDemanda === Number(f[2]) && c.codEsencial === Number(f[3]) && c.codCategoria === Number(f[4]));
          if(varia) avisos.push(`${punto ? punto.nombre : 'Código ' + f[1]}: la cantidad cambia entre TEE; se tomó la del primero.`);
          if(!combo) avisos.push(`${punto ? punto.nombre : 'Código ' + f[1]}: la combinación ${f[2]}-${f[3]}-${f[4]} no es válida; revisa la línea.`);
          return {
            punto: punto ? punto.nombre : `Código ${String(f[1]).trim()}`,
            demanda: combo ? combo.demanda : (SEGCANT_COMBINACIONES.find(c=>c.codDemanda === Number(f[2])) || {}).demanda || '',
            esencial: combo ? combo.esencial : (SEGCANT_COMBINACIONES.find(c=>c.codEsencial === Number(f[3])) || {}).esencial || '',
            categoria: combo ? combo.categoria : (SEGCANT_COMBINACIONES.find(c=>c.codCategoria === Number(f[4])) || {}).categoria || '',
            cantidad: cantidad === null ? '' : String(cantidad)
          };
        });
        if(otros.length) avisos.push(`Se ignoraron ${otros.length} filas de otro comprador.`);
        return {lineas, avisos, codigo:operador};
      }

      // Excel: primero la hoja con los títulos de CUADRO TRIM (punto, tipo de demanda, esencial, categoría, cantidad);
      // si ninguna los tiene, la hoja GENERADOR (las 8 columnas del plano con títulos y los códigos en números).
      // La hoja FORMATO del Excel tiene los mismos títulos que GENERADOR pero con nombres: no sirve y se salta.
      function segcantDesdeExcel(wb){
        const hojas = wb.SheetNames.map(nombre=>({nombre, filas:XLSX.utils.sheet_to_json(wb.Sheets[nombre], {header:1, raw:true, defval:null})}));
        for(const {nombre, filas} of hojas){
          for(let r = 0; r < filas.length; r++){
            const h = (filas[r] || []).map(segcantNorm);
            const col = {
              punto: h.indexOf('PUNTO DE ENTREGA'),
              demanda: h.indexOf('TIPO DE DEMANDA'),
              esencial: h.indexOf('TIPO DE DEMANDA ESENCIAL'),
              categoria: h.indexOf('CATEGORIA ESENCIAL'),
              cantidad: h.findIndex(v=>v.startsWith('CANTIDAD'))
            };
            if(Object.values(col).every(c=>c >= 0)){
              const lineas = [];
              const avisos = [];
              for(const fila of filas.slice(r + 1)){
                const punto = String((fila || [])[col.punto] ?? '').trim();
                if(!punto || segcantNorm(punto) === 'TOTAL') break;
                const valor = fila[col.cantidad];
                if(typeof valor === 'number' && !Number.isInteger(valor)) avisos.push(`${punto}: la cantidad ${valor} tiene decimales; se redondeó.`);
                const punt = segcantPunto(punto);
                lineas.push({
                  punto: punt ? punt.nombre : punto,
                  demanda: segcantCanonico(SEGCANT_DEMANDAS, fila[col.demanda]),
                  esencial: segcantCanonico(SEGCANT_ESENCIALES, fila[col.esencial]),
                  categoria: segcantCanonico(SEGCANT_CATEGORIAS, fila[col.categoria]),
                  cantidad: valor === null || valor === '' ? '' : String(typeof valor === 'number' ? Math.round(valor) : segcantNumero(valor) ?? '')
                });
              }
              return {lineas, avisos, hoja:nombre};
            }
          }
        }
        const esCodigo = v=>/^\d+$/.test(String(v ?? '').trim());
        for(const {nombre, filas} of hojas){
          const r = filas.findIndex(f=>{ const h = (f || []).map(segcantNorm); return h.includes('COMPRADOR') && h.includes('TEE'); });
          if(r < 0) continue;
          const plano = filas.slice(r + 1).filter(f=>f && esCodigo(f[0]) && esCodigo(f[1]));
          if(plano.length) return {...segcantDesdeFilasPlano(plano.map(f=>f.slice(0, 8).map(v=>String(v ?? '').trim()))), hoja:nombre};
        }
        throw new Error('no encontré una hoja con las columnas del cuadro (punto de entrega, tipo de demanda, tipo de demanda esencial, categoría esencial y cantidad).');
      }

      async function segcantImportar(file){
        const estadoEl = document.getElementById('segcant-importar-estado');
        estadoEl.style.color = '';
        estadoEl.textContent = 'Leyendo el archivo...';
        try{
          let resultado;
          if(/\.(csv|txt)$/i.test(file.name)){
            const filas = (await file.text()).split(/\r?\n/).map(l=>l.trim()).filter(Boolean).map(l=>l.split(','));
            if(!filas.length || filas.some(f=>f.length < 8)) throw new Error('el CSV debe tener 8 columnas separadas por coma, sin títulos (como el datos.csv de la macro).');
            resultado = segcantDesdeFilasPlano(filas);
          }else{
            if(typeof XLSX === 'undefined') throw new Error('no se pudo cargar el lector de Excel.');
            resultado = segcantDesdeExcel(XLSX.read(await file.arrayBuffer(), {type:'array'}));
          }
          if(!resultado.lineas.length) throw new Error('el archivo no trae líneas.');
          const estado = segcantEstado();
          const conDatos = estado.lineas.some(l=>String(l.punto).trim() || String(l.cantidad).trim());
          if(conDatos && !window.confirm(`¿Reemplazar las ${estado.lineas.length} líneas del cuadro de ${segcantNombreComprador()} con las ${resultado.lineas.length} del archivo?`)){
            estadoEl.textContent = 'Importación cancelada.';
            return;
          }
          estado.lineas = resultado.lineas;
          // En Otros sin empresa elegida se toma la del archivo (con su razón social si está en el listado).
          const codigoTomado = segcantEmpresa === 'OTROS' && !estado.codigo && resultado.codigo;
          if(codigoTomado){
            const deLista = segcantCompradoresBusqueda.find(c=>c.codigo === resultado.codigo);
            estado.codigo = resultado.codigo;
            estado.nombre = deLista ? deLista.nombre : '';
            segcantPintarCodigo();
            segcantPintarTrimestre();
          }
          segcantGuardar();
          segcantPintarCuadro();
          estadoEl.textContent = `Importadas ${resultado.lineas.length} líneas de ${file.name}${resultado.hoja ? ` (hoja «${resultado.hoja}»)` : ''}.${codigoTomado ? ` Se tomó la empresa del archivo: ${segcantNombreComprador()} (${resultado.codigo}).` : ''} Revisa las cantidades del nuevo trimestre.` + (resultado.avisos.length ? ' ' + resultado.avisos.join(' ') : '');
        }catch(e){
          estadoEl.style.color = 'var(--highlight)';
          estadoEl.textContent = 'No se pudo importar: ' + e.message;
        }
      }

      /* ---------- Íconos informativos flotantes ---------- */

      function segcantInfoCategoria(){
        return '<strong>Código categoría esencial</strong><p>Código del tipo de categoría esencial: i) Estaciones de compresión del SNT, ii) Residenciales y pequeños usuarios comerciales, iii) GNVC, iv) Refinería y v) No esencial.</p>' +
          '<p>Al elegir la categoría, el tipo de demanda y la demanda esencial se ajustan solos. Combinaciones válidas (tipo de demanda · demanda esencial · categoría):</p><ul>' +
          SEGCANT_COMBINACIONES.map(c=>`<li>${htmlEscape(c.demanda)} (${c.codDemanda}) · ${htmlEscape(c.esencial)} (${c.codEsencial}) · ${htmlEscape(c.categoria)} (${c.codCategoria})</li>`).join('') + '</ul>';
      }

      function segcantInfoIniciar(){
        SEGCANT_INFO.categoria = segcantInfoCategoria();
        const panel = document.getElementById('pane-segas-cantidades');
        const pop = document.createElement('div');
        pop.className = 'segcant-pop';
        pop.id = 'segcant-pop';
        pop.setAttribute('role', 'tooltip');
        pop.hidden = true;
        document.body.appendChild(pop);
        let actual = null;
        let fijo = false;

        const mostrar = boton=>{
          actual = boton;
          pop.innerHTML = SEGCANT_INFO[boton.dataset.info] || '';
          pop.hidden = false;
          boton.setAttribute('aria-describedby', 'segcant-pop');
          const r = boton.getBoundingClientRect();
          const ancho = Math.min(380, window.innerWidth - 16);
          pop.style.width = ancho + 'px';
          pop.style.left = Math.max(8, Math.min(r.left + r.width / 2 - ancho / 2, window.innerWidth - ancho - 8)) + 'px';
          const alto = pop.offsetHeight;
          const abajo = r.bottom + 8 + alto <= window.innerHeight || r.top < alto + 16;
          pop.style.top = (abajo ? r.bottom + 8 : r.top - alto - 8) + 'px';
        };
        const ocultar = ()=>{
          if(actual) actual.removeAttribute('aria-describedby');
          actual = null;
          fijo = false;
          pop.hidden = true;
        };

        panel.addEventListener('mouseover', e=>{ const b = e.target.closest('.segcant-info'); if(b && !fijo) mostrar(b); });
        panel.addEventListener('mouseout', e=>{ const b = e.target.closest('.segcant-info'); if(b && !fijo && !b.contains(e.relatedTarget)) ocultar(); });
        panel.addEventListener('focusin', e=>{ const b = e.target.closest('.segcant-info'); if(b && !fijo) mostrar(b); });
        panel.addEventListener('focusout', e=>{ if(e.target.closest('.segcant-info') && !fijo) ocultar(); });
        panel.addEventListener('click', e=>{
          const b = e.target.closest('.segcant-info');
          if(!b) return;
          e.preventDefault();
          if(fijo && actual === b){ ocultar(); return; }
          mostrar(b);
          fijo = true;
        });
        document.addEventListener('click', e=>{ if(fijo && !e.target.closest('.segcant-info') && !pop.contains(e.target)) ocultar(); });
        document.addEventListener('keydown', e=>{ if(e.key === 'Escape' && !pop.hidden) ocultar(); });
        window.addEventListener('scroll', ()=>{ if(!pop.hidden) ocultar(); }, true);
        window.addEventListener('resize', ()=>{ if(!pop.hidden) ocultar(); });
      }

      /* ---------- Arranque ---------- */

      function segcantIniciar(){
        if(!document.getElementById('pane-segas-cantidades') || !document.getElementById('segcant-cuerpo')) return;
        segcantLlenarTrimestres();
        segcantInfoIniciar();
        segcantMenuIniciar();

        document.getElementById('segcant-trimestre').addEventListener('change', event=>{
          const [anio, trim] = event.target.value.split('-').map(Number);
          segcantNegociacion = {anio, trim};
          segcantPintarTrimestre();
          segcantActualizar();
        });
        document.getElementById('segcant-pill-geam').addEventListener('click', ()=>segcantElegirEmpresa('GEAM'));
        document.getElementById('segcant-pill-atk').addEventListener('click', ()=>segcantElegirEmpresa('ATK'));
        document.getElementById('segcant-pill-otros').addEventListener('click', ()=>segcantElegirEmpresa('OTROS', true));
        // Empresa de Otros: mismo buscador que los puntos de entrega.
        const comprador = document.getElementById('segcant-comprador');
        comprador.addEventListener('focus', ()=>segcantMenuAbrir(comprador, true));
        comprador.addEventListener('input', ()=>segcantMenuAbrir(comprador, false));
        comprador.addEventListener('click', ()=>{ if(segcantMenu.el.hidden) segcantMenuAbrir(comprador, true); });
        comprador.addEventListener('keydown', segcantMenuTeclas);
        comprador.addEventListener('blur', ()=>{
          if(segcantMenu.input === comprador) segcantMenuCerrar();
          segcantResolverComprador(comprador.value);
        });

        const cuerpo = document.getElementById('segcant-cuerpo');
        cuerpo.addEventListener('input', event=>{
          const campo = event.target.dataset.campo;
          if(campo !== 'punto' && campo !== 'cantidad') return;
          const i = Number(event.target.closest('tr').dataset.i);
          const linea = segcantEstado().lineas[i];
          if(campo === 'cantidad'){
            const limpio = event.target.value.replace(/\D/g, '');
            if(limpio !== event.target.value) event.target.value = limpio;
            linea.cantidad = limpio;
          }else{
            linea.punto = event.target.value;
          }
          segcantGuardar();
          segcantActualizar();
          if(campo === 'punto') segcantMenuAbrir(event.target, false);
        });
        cuerpo.addEventListener('focusin', event=>{ if(event.target.dataset.campo === 'punto') segcantMenuAbrir(event.target, true); });
        cuerpo.addEventListener('click', event=>{
          // Si se cerró con Escape, un clic en el campo lo vuelve a abrir.
          if(event.target.dataset.campo === 'punto' && segcantMenu.el.hidden) segcantMenuAbrir(event.target, true);
        });
        cuerpo.addEventListener('keydown', event=>{ if(event.target.dataset.campo === 'punto') segcantMenuTeclas(event); });
        // Al salir del punto se cierra la lista y se deja escrito como en el listado (mayúsculas y tildes).
        cuerpo.addEventListener('focusout', event=>{
          if(event.target.dataset.campo !== 'punto') return;
          if(segcantMenu.input === event.target) segcantMenuCerrar();
          const punto = segcantPunto(event.target.value);
          if(punto && event.target.value !== punto.nombre){
            event.target.value = punto.nombre;
            segcantEstado().lineas[Number(event.target.closest('tr').dataset.i)].punto = punto.nombre;
            segcantGuardar();
          }
          segcantActualizar();
        });
        cuerpo.addEventListener('change', event=>{
          const campo = event.target.dataset.campo;
          if(campo !== 'demanda' && campo !== 'esencial' && campo !== 'categoria') return;
          const i = Number(event.target.closest('tr').dataset.i);
          const linea = segcantEstado().lineas[i];
          linea[campo] = event.target.value;
          // La categoría manda: al elegirla, el tipo de demanda y la demanda esencial se ajustan a una combinación válida.
          if(campo === 'categoria') segcantAjustarACategoria(linea);
          // Si al cambiar el tipo de demanda la categoría ya no aplica, se deja vacía para escogerla de nuevo.
          else if(linea.categoria && !segcantCategoriasPara(linea.demanda, linea.esencial).includes(linea.categoria)) linea.categoria = '';
          segcantGuardar();
          segcantPintarFila(i);
          const select = document.querySelector(`#segcant-cuerpo tr[data-i="${i}"] select[data-campo="${campo}"]`);
          if(select) select.focus();
          segcantActualizar();
        });
        cuerpo.addEventListener('click', event=>{
          const boton = event.target.closest('[data-quitar]');
          if(!boton) return;
          const estado = segcantEstado();
          estado.lineas.splice(Number(boton.dataset.quitar), 1);
          if(!estado.lineas.length) estado.lineas.push(segcantLineaVacia());
          segcantGuardar();
          segcantPintarCuadro();
        });

        document.getElementById('segcant-agregar').addEventListener('click', ()=>{
          const estado = segcantEstado();
          estado.lineas.push(segcantLineaVacia(estado.lineas[estado.lineas.length - 1]));
          segcantGuardar();
          segcantPintarCuadro();
          const filas = document.querySelectorAll('#segcant-cuerpo .segcant-punto');
          if(filas.length) filas[filas.length - 1].focus();
        });
        document.getElementById('segcant-limpiar').addEventListener('click', ()=>{
          const estado = segcantEstado();
          if(!window.confirm(`¿Borrar las ${estado.lineas.length} líneas del cuadro de ${segcantNombreComprador()}?`)) return;
          estado.lineas = [segcantLineaVacia()];
          segcantGuardar();
          segcantPintarCuadro();
        });
        const importar = document.getElementById('segcant-importar');
        importar.addEventListener('change', ()=>{ if(importar.files && importar.files[0]) segcantImportar(importar.files[0]); importar.value = ''; });

        const alternar = (botonId, panelId, texto)=>{
          const boton = document.getElementById(botonId);
          boton.addEventListener('click', ()=>{
            const panelEl = document.getElementById(panelId);
            panelEl.hidden = !panelEl.hidden;
            boton.setAttribute('aria-expanded', String(!panelEl.hidden));
            boton.textContent = panelEl.hidden ? `Ver ${texto} ▾` : `Ocultar ${texto} ▴`;
          });
        };
        alternar('segcant-ver-tee', 'segcant-tee', 'los 40 TEE');
        alternar('segcant-ver-csv', 'segcant-preview', 'CSV');

        document.getElementById('segcant-descargar').addEventListener('click', ()=>{
          if(!segcantResultado) return;
          downloadBlob(new Blob([segcantResultado.texto], {type:'text/csv'}), segcantResultado.nombre);
          flash(document.getElementById('segcant-estado'), 'Descargado: ' + segcantResultado.nombre);
        });
        document.getElementById('segcant-copiar').addEventListener('click', async ()=>{
          if(!segcantResultado) return;
          const boton = document.getElementById('segcant-copiar');
          const ok = await copyTextToClipboard(segcantResultado.texto);
          flash(document.getElementById('segcant-estado'), ok ? 'CSV copiado.' : 'No se pudo copiar.', ok ? 'ok' : 'error');
          if(!ok) return;
          clearTimeout(boton._copiadoTimer);
          boton.classList.add('copiado');
          boton._copiadoTimer = setTimeout(()=>boton.classList.remove('copiado'), 2500);
        });

        segcantElegirEmpresa('GEAM');
      }

      segcantIniciar();
