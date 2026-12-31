const request = require('supertest');
const app = require('../server');

describe('Pruebas de Integración - API TaskFlow', () => {
  let proyectoCreadoId;

  // Prueba 1: GET /api/proyectos
  test('1. GET /api/proyectos debe responder 200 y devolver un arreglo JSON', async () => {
    const res = await request(app).get('/api/proyectos');
    expect(res.statusCode).toBe(200);
    expect(res.headers['content-type']).toMatch(/application\/json/);
    expect(Array.isArray(res.body)).toBe(true);
  });

  // Prueba 2: POST /api/proyectos (caso exitoso)
  test('2. POST /api/proyectos debe crear un proyecto y devolver código 201', async () => {
    const res = await request(app)
      .post('/api/proyectos')
      .send({ nombre: 'Proyecto de Prueba Jest', descripcion: 'Creado automáticamente' });

    expect(res.statusCode).toBe(201);
    expect(res.body).toHaveProperty('id');
    expect(res.body.nombre).toBe('Proyecto de Prueba Jest');
    proyectoCreadoId = res.body.id;
  });

  // Prueba 3: POST /api/proyectos (caso inválido)
  test('3. POST /api/proyectos con nombre vacío debe devolver código 400', async () => {
    const res = await request(app)
      .post('/api/proyectos')
      .send({ nombre: '' });

    expect(res.statusCode).toBe(400);
    expect(res.body).toHaveProperty('error');
  });

  // Prueba 4: DELETE /api/proyectos/:id (recurso inexistente)
  test('4. DELETE /api/proyectos/:id inexistente debe devolver código 404', async () => {
    const res = await request(app).delete('/api/proyectos/999999');
    expect(res.statusCode).toBe(404);
    expect(res.body).toHaveProperty('error');
  });

  // Limpieza: borrar el proyecto creado en la Prueba 2
  afterAll(async () => {
    if (proyectoCreadoId) {
      await request(app).delete(`/api/proyectos/${proyectoCreadoId}`);
    }
  });
});