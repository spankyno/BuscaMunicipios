Datos del mapa (se cargan desde /data):
- provinces.json      Límites provinciales (GeoJSON simplificado, solo propiedad CC_2).
- municipalities.json Localidades con nombre (ETIQUETA), población (POBLACION) y coordenadas.

provinces.json se generó desde el GeoJSON original (11 MB) con mapshaper, conservando
la topología compartida entre provincias (sin huecos ni solapes):

  mapshaper provincias_original.json -simplify dp interval=100 keep-shapes \
            -o provinces.json precision=0.0001 format=geojson

La app no usa ninguna propiedad de las provincias; se dejó solo CC_2 (código INE).
