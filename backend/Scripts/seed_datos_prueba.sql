-- Datos de prueba — Lana & Lino
-- Ejecutar después de lanaylino.sql y scriptTablaCarrito.sql
--
-- Credenciales de prueba:
--   Admin:   admin@lanaylino.com   / admin1234
--   Usuario: usuario@lanaylino.com / usuario1234

-- Usuarios
INSERT INTO usuario (nombre, apellido, email, password, direccion, telefono, rol) VALUES
('Admin',  'Lana',      'admin@lanaylino.com',   'admin1234',   'Av. Corrientes 1234, CABA', '1100000001', 'admin'),
('María',  'González',  'usuario@lanaylino.com', 'usuario1234', 'Av. Santa Fe 567, CABA',    '1122334455', 'usuario');

-- Categorías
INSERT INTO categoria (nombre) VALUES
('Remeras'),
('Pantalones'),
('Vestidos'),
('Sacos'),
('Accesorios');

-- Productos
INSERT INTO producto (nombre, descripcion, precio, genero, id_categoria, imagen) VALUES
('Remera oversize lino',     'Remera holgada de lino natural. Cuello redondo y manga corta, caída suave. Ideal para los días de calor.',                  12500, 'Mujer',   1, 'https://picsum.photos/seed/ll-remera1/400/500'),
('Remera básica algodón',    'Remera lisa de algodón peinado. Corte recto clásico, disponible en varios colores. Cómoda y versátil para el día a día.',    9800,  'Unisex',  1, 'https://picsum.photos/seed/ll-remera2/400/500'),
('Pantalón fluido lino',     'Pantalón de lino con cintura elástica y bolsillos laterales. Caída suave y liviana, perfecta para el verano.',              22000, 'Mujer',   2, 'https://picsum.photos/seed/ll-pantalon1/400/500'),
('Pantalón chino algodón',   'Pantalón chino de algodón stretch con corte slim. Versátil para el trabajo o el fin de semana.',                            25000, 'Hombre',  2, 'https://picsum.photos/seed/ll-pantalon2/400/500'),
('Vestido midi lino',        'Vestido midi de lino con botones frontales y escote V. Elegante y fresco para la temporada cálida.',                        38000, 'Mujer',   3, 'https://picsum.photos/seed/ll-vestido1/400/500'),
('Vestido camisero',         'Vestido camisero de algodón con cintura ajustable. Estilo clásico y atemporal que combina con todo.',                       32000, 'Mujer',   3, 'https://picsum.photos/seed/ll-vestido2/400/500'),
('Saco oversize lana',       'Saco de lana merino estructurado, corte oversize. Forro interior y bolsillos internos. Abrigo con estilo.',                 55000, 'Mujer',   4, 'https://picsum.photos/seed/ll-saco1/400/500'),
('Cardigan merino abierto',  'Cardigan de lana merino fina con tejido semi-abierto. Suave, liviano y abrigado. Ideal para media estación.',               48000, 'Unisex',  4, 'https://picsum.photos/seed/ll-cardigan1/400/500'),
('Bolso tote lino',          'Bolso tote de lino crudo con manijas de cuerina. Amplio, resistente y sustentable. Perfecto para el día a día.',             18000, 'Unisex',  5, 'https://picsum.photos/seed/ll-bolso1/400/500'),
('Camisa lino manga larga',  'Camisa de lino con cuello clásico y botones de nácar. Corte regular, fresca y elegante para cualquier ocasión.',            28000, 'Hombre',  1, 'https://picsum.photos/seed/ll-camisa1/400/500');

-- Inventario — Producto 1: Remera oversize lino
INSERT INTO inventario (talle, color, stock, id_producto) VALUES
('S', 'crudo',  5, 1),
('M', 'crudo',  8, 1),
('L', 'crudo',  3, 1),
('M', 'negro',  6, 1),
('L', 'negro',  4, 1),
('M', 'arena',  5, 1);

-- Inventario — Producto 2: Remera básica algodón
INSERT INTO inventario (talle, color, stock, id_producto) VALUES
('S',  'blanco', 10, 2),
('M',  'blanco', 12, 2),
('L',  'blanco',  8, 2),
('XL', 'blanco',  4, 2),
('M',  'gris',    7, 2),
('L',  'gris',    5, 2),
('M',  'negro',   9, 2),
('L',  'negro',   6, 2);

-- Inventario — Producto 3: Pantalón fluido lino
INSERT INTO inventario (talle, color, stock, id_producto) VALUES
('S', 'beige',  4, 3),
('M', 'beige',  6, 3),
('L', 'beige',  3, 3),
('M', 'blanco', 5, 3),
('L', 'blanco', 2, 3),
('M', 'crudo',  4, 3);

-- Inventario — Producto 4: Pantalón chino algodón
INSERT INTO inventario (talle, color, stock, id_producto) VALUES
('28', 'beige', 3, 4),
('30', 'beige', 5, 4),
('32', 'beige', 6, 4),
('34', 'beige', 4, 4),
('30', 'navy',  4, 4),
('32', 'navy',  5, 4),
('34', 'navy',  3, 4);

-- Inventario — Producto 5: Vestido midi lino
INSERT INTO inventario (talle, color, stock, id_producto) VALUES
('S', 'crudo',     3, 5),
('M', 'crudo',     5, 5),
('L', 'crudo',     2, 5),
('S', 'terracota', 4, 5),
('M', 'terracota', 3, 5),
('L', 'terracota', 1, 5);

-- Inventario — Producto 6: Vestido camisero
INSERT INTO inventario (talle, color, stock, id_producto) VALUES
('S', 'blanco', 4, 6),
('M', 'blanco', 6, 6),
('L', 'blanco', 3, 6),
('M', 'rayas',  5, 6),
('L', 'rayas',  3, 6);

-- Inventario — Producto 7: Saco oversize lana
INSERT INTO inventario (talle, color, stock, id_producto) VALUES
('S', 'camel', 2, 7),
('M', 'camel', 4, 7),
('L', 'camel', 3, 7),
('M', 'gris',  3, 7),
('L', 'gris',  2, 7);

-- Inventario — Producto 8: Cardigan merino abierto
INSERT INTO inventario (talle, color, stock, id_producto) VALUES
('S',  'crudo', 5, 8),
('M',  'crudo', 6, 8),
('L',  'crudo', 4, 8),
('XL', 'crudo', 2, 8),
('M',  'arena', 4, 8),
('L',  'arena', 3, 8);

-- Inventario — Producto 9: Bolso tote lino
INSERT INTO inventario (talle, color, stock, id_producto) VALUES
('Único', 'crudo', 10, 9),
('Único', 'negro',  7, 9),
('Único', 'arena',  5, 9);

-- Inventario — Producto 10: Camisa lino manga larga
INSERT INTO inventario (talle, color, stock, id_producto) VALUES
('S',  'blanco',  4, 10),
('M',  'blanco',  6, 10),
('L',  'blanco',  5, 10),
('XL', 'blanco',  3, 10),
('M',  'celeste', 4, 10),
('L',  'celeste', 3, 10),
('M',  'crudo',   4, 10);
