import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import dotenv from "dotenv";
import { MongoClient, ObjectId, ServerApiVersion } from "mongodb";
import jwt from 'jsonwebtoken';

dotenv.config();
const app = express();

app.use(cors({
  origin: "http://localhost:5173",
  credentials:true
}));
app.use(express.json());
app.use(cookieParser());

const verifyToken = (req, res, next) =>{
  const token = req.cookies?.token;
  if(!token){
    return res.status(401).send({message: "Unauthorized access"})
  }
  jwt.verify(token, process.env.JWT_SECRET, (err, decoded)=>{
    if(err){
      return res.status(401).send({message: 'Unauthorized access'});
    }
    req.user = decoded;
    next();
  })
}

const port = process.env.PORT || 3000;

const uri = `mongodb+srv://${process.env.DB_NAME}:${process.env.DB_PASSWORD}@cluster1.4utyr.mongodb.net/?retryWrites=true&w=majority&appName=Cluster1`;

// Create a MongoClient with a MongoClientOptions object to set the Stable API version
const client = new MongoClient(uri, {serverApi: {version: ServerApiVersion.v1,strict: true,deprecationErrors: true,}});

async function run() {
  try {
    // Connect the client to the server	(optional starting in v4.7)
    await client.connect();
    // Send a ping to confirm a successful connection
    await client.db("admin").command({ ping: 1 });
    console.log("Pinged your deployment. You successfully connected to MongoDB!");
    const database = client.db('amader_gram');
    const usersCollection = database.collection('users');

    app.post('/jwt', (req, res)=>{
      const {email} = req.body;
      const token = jwt.sign({email}, process.env.JWT_SECRET, {expiresIn: '1h'});
      res.cookie('token', token, {
        httpOnly: true,
        secure: false,
      })
      .send({success: true});
    });
    app.post('/logout', (req, res)=>{
      res.clearCookie('token', {
        httpOnly: true,
        secure: false,
      })
      .send({success: true});
    });

    app.post('/users', async(req, res)=>{
      const body = req.body;
      const result = await usersCollection.insertOne(body);
      res.send(result);
    })
    app.get('/users', async(req, res)=>{
      const result = await usersCollection.find().toArray();
      res.send(result);
    })
    app.get('/profile/:email', async(req, res)=>{
      const email = req.params.email;
      console.log('email',email);
      const query = {email: email};
      const result = await usersCollection.findOne(query);
      res.send(result);
    })
  } finally {
    // Ensures that the client will close when you finish/error
    // await client.close();
  }
}
run().catch(console.dir);

app.get('/', (req, res)=>{
  res.send('Amader gram server is running.')
});
app.listen(port, ()=>{
  console.log(`Amader gram server is running on port: ${port}`)
})

