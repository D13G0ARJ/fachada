# Banco Norte, sala de control

Ejemplo de la skill Fachada. El parque, las cifras, las averías y los barcos son inventados.

## Nicho
- Quién: la persona del turno de noche, doce horas ante la pantalla y con poca luz; en el teléfono, quien está de guardia.
- Qué decide: qué máquina se repara primero y en qué salida, porque la mar solo deja pasar unas horas.
- Qué mira: potencia frente a lo previsto y por qué falta, alarmas sin reconocer, ola y viento.
- Qué le cuesta caro: confundir una previsión con lo que pasa ahora, o mandar un barco que no vuelve a tiempo.
- Palabras del oficio: estela, a bandera, ventana, traslado, reconocer una alarma.

## Dirección
Un parte marino, no un cuadro de mandos: gris de peltre, letra tranquila y el mar como única imagen. El color queda para lo que va mal.

## Firma
El mar con las estelas a la vista y, debajo, el turno en franjas. Una sola línea vertical corta viento, potencia, ola y barcos, y mueve también el mapa.

## Fichas
Viven en `src/styles/tokens.css`.
- Hueso: lo elegido, la hora que se mira y la acción principal. Nada más.
- Rojo: máquina parada. Ámbar: da menos o no se sabe. Verde agua: se puede salir.
- Hanken Grotesk, cuatro tamaños (12, 13, 15 y 20 px) y la cifra de potencia.
- Radios de 3, 5 y 8 px. Paneles pegados, separados por una línea; solo flota lo que tapa el mapa.

## Movimiento
- Se mueve lo que se mueve en el mar: agua, aspas a su velocidad real, barcos.
- La interfaz responde en 120 ms; el detalle entra en 320 ms. Ninguna animación de entrada.
- Con movimiento reducido el mar se queda quieto y la cámara salta en vez de viajar.
- Sin gráfica capaz, queda la imagen fija de las 02:40 y todo lo demás funciona.

## Coherencia
Todas las cifras salen de `src/model/park.js`: viento, estelas, curva de potencia, averías y salidas reservadas. No hay ningún número escrito a mano en la pantalla.

## Qué evitar
- Tarjetas sueltas, brillos de neón, relojes de aguja o más de un color por estado.
- Decir "se puede salir" según la hora que se mira: esa frase cuenta siempre desde ahora.
- Reservar o reconocer sin poder deshacerlo.

## Construir
`npm install && npm run build` deja en `dist/` lo que carga `index.html`, que se abre con doble clic.
