const { Client, GatewayIntentBits, PermissionsBitField } = require('discord.js');

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent
  ]
});

// CONFIG
const TEMPO_PERGUNTA = 10 * 60 * 1000; // 10 minutos
const TEMPO_RESPOSTA = 30 * 1000; // 30 segundos
// normalizar texto
function normalizar(texto) {
  return texto.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim();
}

// 200 perguntas reais
const perguntas = require('./perguntas.json');

// controle
let quizAtivo = false;
let canalQuiz = null;
let perguntaAtual = null;
let modoAguardando = false;
let timerPergunta = null;

// agendar
function agendarPergunta() {
  if (!quizAtivo || !canalQuiz) return;

  clearTimeout(timerPergunta);

  timerPergunta = setTimeout(() => {
    enviarPergunta();
  }, TEMPO_PERGUNTA);
}

// enviar pergunta
function enviarPergunta() {
  if (!quizAtivo || !canalQuiz) return;

  const p = perguntas[Math.floor(Math.random() * perguntas.length)];
  perguntaAtual = p;
  modoAguardando = false;

  canalQuiz.send(`🧠 **Pergunta:** ${p.pergunta}`);

  setTimeout(() => {
    if (perguntaAtual === p) {
      canalQuiz.send("⏰ Ninguém respondeu... aguardando atividade.");
      perguntaAtual = null;
      modoAguardando = true;
    }
  }, TEMPO_RESPOSTA);
}

// eventos
client.on("messageCreate", (message) => {
  if (message.author.bot) return;

  // ON (admin)
  if (message.content === "!quiz on") {
    if (!message.member.permissions.has(PermissionsBitField.Flags.Administrator)) {
      return message.reply("❌ Você não tem permissão.");
    }

    quizAtivo = true;
    canalQuiz = message.channel;
    modoAguardando = false;

    message.reply("✅ Quiz ativado!");
    agendarPergunta();
  }

  // OFF (admin)
  if (message.content === "!quiz off") {
    if (!message.member.permissions.has(PermissionsBitField.Flags.Administrator)) {
      return message.reply("❌ Você não tem permissão.");
    }

    quizAtivo = false;
    perguntaAtual = null;
    clearTimeout(timerPergunta);

    message.reply("❌ Quiz desativado!");
  }

  // resposta
  if (quizAtivo && perguntaAtual) {
    if (normalizar(message.content) === normalizar(perguntaAtual.resposta)) {
      message.reply(`🎉 ${message.author.username} acertou!`);
      perguntaAtual = null;

      agendarPergunta();
    }
  }

  // modo aguardando
  if (quizAtivo && modoAguardando && !perguntaAtual) {
    modoAguardando = false;
    agendarPergunta();
  }
});

client.once("ready", () => {
  console.log(`🔥 Logado como ${client.user.tag}`);
});

client.login(process.env.TOKEN);