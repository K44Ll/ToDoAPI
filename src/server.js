const fastify = require('fastify')()
const path = require('path')
const sqlite3 = require('better-sqlite3')
const Table = require('cli-table3')
const nodemailer = require('nodemailer')
const dotenv = require('dotenv')

dotenv.config()

const transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS
    }
})

const db = new sqlite3(path.join(__dirname, '../data/db.db'))

fastify.get('/getapikey', (req, reply) => {
    const apikey = require('crypto').randomBytes(32).toString('hex')
    db.prepare(`CREATE TABLE IF NOT EXISTS [${apikey}] (ID INTEGER PRIMARY KEY AUTOINCREMENT, TAREFA, STATUS)`).run()
    reply.send({ message: `Sua chave de API é: ${apikey}` })
})

fastify.post('/addtarefa/:apikey', (req, reply) => {
    db.prepare(`INSERT INTO [${req.params.apikey}](TAREFA, STATUS) VALUES (?, ?)`).run(req.body.TAREFA, 'pendente')
    reply.send({ message: 'Tarefa adicionada com sucesso!' })
})

fastify.get('/gettarefas/:apikey', (req, reply) => {
    const tarefas = db.prepare(`SELECT * FROM [${req.params.apikey}]`).all()

    const t = new Table({ head: ['ID', 'TAREFA', 'STATUS'] })
    t.push(...tarefas.map(tarefa => [tarefa.ID, tarefa.TAREFA, tarefa.STATUS]))

    reply.send(t.toString())
})

fastify.post('/concluido/:apikey', (req, reply) => {
    db.prepare(`UPDATE [${req.params.apikey}] SET STATUS = 'concluido' WHERE ID = ?`).run(req.body.ID)
    reply.send({ message: 'Tarefa marcada como concluída!' })
})

fastify.post('/procastinacao/:apikey', async (req, reply) => {
    const userEmail = req.body.EMAIL
    const lembrarem = req.body.LEMBRAREM

    await new Promise(resolve => setTimeout(resolve, lembrarem * 1000))
    await transporter.sendMail({
        from: process.env.EMAIL_USER,
        to: userEmail,
        subject: 'BORA FAZER ESSA TAREFA, VAGABUNDO!',
        text: 'PARE DE PROCRASTINAR E FAÇA ESSA TAREFA AGORA! VOCÊ CONSEGUE, VAI LÁ!'
    })

    reply.send({ message: 'Lembrete enviado!' })
})

fastify.listen({ port: 9090 })
console.log('Servidor rodando em http://localhost:9090')