import express from "express"
import cors from "cors"
import swaggerUi from "swagger-ui-express"
import swaggerDocument from './src/docs/rentals-openapi.json' with { type: "json" }

const app = express()
const PORT = 3000

app.use(express.json())
app.use(express.urlencoded({ extended: false }))
app.use(cors())

app.use('/docs',swaggerUi.serve)
app.get('/docs',swaggerUi.setup(swaggerDocument))

app.listen(PORT, () => console.log(`Server is running on port http://localhost:${PORT}`))