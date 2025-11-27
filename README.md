# POC: Auto-Asistente de Taller VOIP y Chat con Lógica de Backend en Node.js

Este proyecto es una Prueba de Concepto (Proof of Concept, POC) que demuestra la lógica funcional de un sistema de automatización para la industria automotriz. El objetivo es mostrar la capacidad de manejar dos canales críticos (voz y texto) e integrarlos con un backend robusto en Node.js para la captura de leads (CRM).

## 💡 Funcionalidades Demostradas

El backend maneja de forma eficiente la lógica de atención al cliente para cotizaciones y consultas:

### 1. Automatización de Llamadas (VOIP)

* **IVR Básico:** Menú telefónico funcional que guía al usuario a través de opciones de cotización o ventas.
* **Captura de Datos por Voz:** El sistema utiliza la **API de Twilio** para grabar la solicitud del cliente (ej. "cambio de aceite") y obtener una **transcripción a texto**.
* **Almacenamiento de Leads VOIP:** La transcripción y el número de teléfono del cliente se almacenan automáticamente.

### 2. Chatbot Conversacional

* **Flujo Secuencial:** Lógica de máquina de estados para un flujo de cotización en 3 pasos: Saludo, Tipo de Vehículo, y Email.
* **Validación de Datos:** El sistema incluye una validación simple para garantizar que la entrada del usuario sea un formato de correo electrónico válido.
* **Almacenamiento de Leads Chat:** Los datos del vehículo y el email se almacenan en el mismo sistema de leads que el componente VOIP.

## Tecnologías Utilizadas

* **Backend Runtime:** Node.js
* **Framework:** Express.js
* **VOIP/Chat API:** Twilio (librería oficial `twilio`)
* **Persistencia:** Array en memoria (simulando una conexión a Base de Datos/CRM).

## Cómo Ejecutar el Proyecto

Para probar el código, necesitarás Node.js, una cuenta de Twilio (para el VOIP) y ngrok (para exponer el servidor local).

1.  **Instalar Dependencias:**
    ```bash
    npm install
    ```
2.  **Iniciar el Servidor:**
    ```bash
    node server.js
    ```
3.  **Exponer a Internet (para Twilio):** En una terminal separada:
    ```bash
    ngrok http 3000
    ```
4.  **Prueba de VOIP:** Configura tu número de Twilio para que apunte a `[URL_NGROK]/incoming-call`.
5.  **Prueba de Chat:** Usa Postman para enviar peticiones `POST` a `[URL_NGROK]/incoming-chat` con datos simulados en el cuerpo (ej: `{"From": "+54911...", "Body": "Hola"}`).