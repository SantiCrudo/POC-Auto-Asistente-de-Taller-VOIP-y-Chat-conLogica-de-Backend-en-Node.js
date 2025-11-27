const express = require('express');
const bodyParser = require('body-parser');
const twilio = require('twilio');
const app = express();
const port = 3000;

// Configuración de base de datos simple (simulación de almacenamiento)
const leads = [];

const chatSessions = {}; 

// Función de utilidad para validar emails (Tarea B del proyecto)
function isValidEmail(email) {
    // Expresión regular simple para validar formato de email
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
}

app.use(bodyParser.urlencoded({ extended: false }));

// 1. RUTA PRINCIPAL (IVR BÁSICO) - /incoming-call
app.post('/incoming-call', (req, res) => {
    const twiml = new twilio.twiml.VoiceResponse();
    
    twiml.say(
        'Gracias por llamar a Taller Auto-Rápido.',
        { voice: 'woman', language: 'es-MX' }
    );

    const gather = twiml.gather({
        numDigits: 1, 
        timeout: 5,   
        action: '/handle-gather' 
    });
    
    gather.say( 
        'Presione 1 para cotizar un servicio, o 2 para hablar con ventas.' 
    [cite_start]); 

    twiml.redirect('/incoming-call');

    res.type('text/xml');
    res.send(twiml.toString());
});


// 2. RUTA PARA PROCESAR LA ENTRADA DEL USUARIO - /handle-gather
app.post('/handle-gather', (req, res) => {
    const twiml = new twilio.twiml.VoiceResponse();
    const digit = req.body.Digits; 

    if (digit === '1') {
        twiml.say('Ha seleccionado cotizar un servicio. Por favor, díganos en voz alta qué servicio requiere. Por ejemplo: cambio de aceite.');
        
        // Redirige a la nueva ruta para grabar la voz
        twiml.redirect('/record-service'); 

    } else if (digit === '2') {
        twiml.say('Transfiriendo su llamada a nuestro equipo de ventas.');
        twiml.hangup(); 

    } else {
        twiml.say('Opción no válida.');
        twiml.redirect('/incoming-call'); 
    }

    res.type('text/xml');
    res.send(twiml.toString());
});


// 3. RUTA PARA GRABAR LA VOZ DEL USUARIO (TAREA B) - /record-service
app.post('/record-service', (req, res) => {
    const twiml = new twilio.twiml.VoiceResponse();

    // <Record> pide la grabación y la transcripción.
    twiml.record({
        // La URL a donde Twilio enviará la transcripción como texto
        transcribeCallback: '/handle-transcription', 
        maxLength: 15, // Máximo 15 segundos para ser breve
        transcribe: true // CRÍTICO: Pide la transcripción a texto
    });
    
    // Si la grabación falla, termina la llamada
    twiml.say('No hemos podido grabar su mensaje. Adiós.');
    twiml.hangup();

    res.type('text/xml');
    res.send(twiml.toString());
});


// 4. RUTA PARA ALMACENAR EL LEAD (TAREA C) - /handle-transcription
app.post('/handle-transcription', (req, res) => {
    const twiml = new twilio.twiml.VoiceResponse();
    
    // Twilio envía la transcripción de la voz y los datos de la llamada en el body
    const transcription = req.body.TranscriptionText;
    const phoneNumber = req.body.From; // Número del cliente
    
    // Almacenamiento del Lead
    if (transcription && transcription.trim().length > 0) {
        leads.push({
            channel: 'VOIP',
            phone: phoneNumber,
            service_requested: transcription.trim(),
            date: new Date().toISOString()
        });

        twiml.say(`Gracias. Hemos registrado que necesita el servicio: ${transcription}. Un agente le contactará pronto.`);
    } else {
        twiml.say('No hemos podido entender su solicitud. Un agente le devolverá la llamada.');
    }
    
    twiml.hangup(); // Terminar la llamada

    res.type('text/xml');
    res.send(twiml.toString());
    
    // Muestra el lead en la consola (para la demo)
    console.log('--- NUEVO LEAD VOIP REGISTRADO ---');
    console.log(leads[leads.length - 1]);
});

// 5. RUTA PRINCIPAL DEL CHATBOT - /incoming-chat
// Función: Procesa el mensaje del usuario y avanza el flujo conversacional.
app.post('/incoming-chat', (req, res) => {
    const incomingMessage = req.body.Body || req.body.message; // Mensaje del usuario
    const userId = req.body.From || 'chat-user-123'; // ID del usuario (simulado por el número de teléfono)
    let responseText = '';

    // Obtener la sesión actual del usuario o iniciar una nueva
    if (!chatSessions[userId]) {
        // Iniciar un nuevo flujo conversacional (Tarea A, Paso 1: Saludo)
        chatSessions[userId] = { 
            step: 0, // 0: Inicio, 1: Esperando vehículo, 2: Esperando email
            data: { 
                channel: 'Chat',
                phone: userId 
            }
        };
        
        responseText = '¡Hola! Bienvenido a Taller Auto-Rápido. Para empezar una cotización, por favor, dime: ¿Qué tipo de vehículo tienes (ej: Ford Fiesta, Chevrolet Onix, etc.)?';
        chatSessions[userId].step = 1;

    } else {
        // Si ya hay una sesión, procesar el mensaje actual
        const currentStep = chatSessions[userId].step;
        
        if (currentStep === 1) {
            // Tarea A, Paso 2: Esperando tipo de vehículo
            chatSessions[userId].data.vehicle = incomingMessage;
            
            // Avanzar al paso 3: Preguntar email
            responseText = '¡Excelente! ¿Cuál es el email al que debemos enviar tu cotización?';
            chatSessions[userId].step = 2;

        } else if (currentStep === 2) {
            // Tarea A, Paso 3 & Tarea B: Esperando y validando email
            const email = incomingMessage.trim();
            
            if (isValidEmail(email)) {
                // Validación Exitosa (Tarea B)
                chatSessions[userId].data.email = email;
                
                // Almacenamiento del Lead (Tarea C)
                leads.push(chatSessions[userId].data);
                
                responseText = '¡Gracias! Hemos registrado tu solicitud. Te enviaremos tu cotización a ' + email + ' pronto. ¡Hasta luego!';
                
                // Finalizar la sesión
                delete chatSessions[userId];
                
                console.log('--- NUEVO LEAD CHAT REGISTRADO ---');
                console.log(leads[leads.length - 1]);
                
            } else {
                // Validación Fallida (Tarea B)
                responseText = 'Ese formato de email no es válido. Por favor, ingresa una dirección de email correcta (ej: tu@correo.com).';
            }
        } else {
            // Si el usuario envía un mensaje inesperado, reiniciamos o damos instrucciones
            responseText = 'Lo siento, no entendí tu último mensaje. Escribe "Hola" para comenzar una nueva cotización.';
            delete chatSessions[userId];
        }
    }
    
    // El chatbot siempre debe devolver una respuesta de texto
    res.type('text/plain');
    res.send(responseText);
});


// 6. RUTA PARA VERIFICAR LOS LEADS (Opcional, para la demo)
app.get('/leads', (req, res) => {
    res.json(leads);
});


app.listen(port, () => {
    console.log(`Servidor de Node.js escuchando en http://localhost:${port}`);
    console.log(`Total Leads registrados: ${leads.length}`);
    console.log('VOIP Webhook: /incoming-call');
    console.log('Chatbot Webhook: /incoming-chat');
});

app.listen(port, () => {
    console.log(`Servidor de Node.js escuchando en http://localhost:${port}`);
    console.log('¡Recuerda usar ngrok para exponer este puerto 3000 a Twilio!');
});