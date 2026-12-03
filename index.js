const express = require("express");
const cors = require("cors");
const { MongoClient,ObjectId } = require("mongodb");
require("dotenv").config();
const productsData = require("./products.json");
const extraProductsData = require("./products-extra.json");
const app = express();
const PORT = process.env.PORT || 5000;

const client = new MongoClient(process.env.MONGODB_URI);

let categoryCollection;
let productCollection;
let subscriberCollection;

app.use(cors());
app.use(express.json());

// MongoDB Connection
async function connectToMongoDB() {
  try {
    // await client.connect();

    const db = client.db("suncart");
    categoryCollection = db.collection("categories");
    productCollection = db.collection("products");
    subscriberCollection=db.collection("subscribers");

    console.log("MongoDB Connected Successfully!");
  } catch (error) {
    console.log("MongoDB Connection Failed:", error);
  }
}

// Test API
app.get("/", (req, res) => {
  res.send("SunCart Server is Connected");
});
// Get API categories

app.get('/categories', async(req,res)=>{
  try{
    const result = await categoryCollection.find().toArray();
    res.status(200).json(result);

  }catch(error){
    res.status(500).json({
      message: "Failed to fetch categories",
      error: error.message,
    })

  }
})
//post API categories

app.post('/categories',async(req,res)=>{
  try{
    const categoryData = req.body;
  const result = await categoryCollection.insertMany(categoryData);
  res.status(201).json({
    message: "Categroy created successfully",
    insertedId: result.insertedId,
  });
  }
  catch(error){
    res.status(500).json({
      message: "Failed to create categories",
      error: error.message,
    });

  }

})
//Seed API insert initial products
app.post('/products/seed', async(req,res)=>{
  try{
    //check existing products
    const existingProducts = await productCollection.countDocuments();
    if(existingProducts>0){
      return res.status(409).json({
        message: "Products already exist. Seed skipped.",
      })
    }
    //insert products into mongodb
    const result = await productCollection.insertMany(productsData);
    res.status(201).json({
      message: "Products inserted successfully",
      insertedCount: result.insertedCount,
      insertedId: result.insertedIds,

    })
    
  }catch(error){

    res.status(500).json({
      message: "Failed to insert products",
      error: error.message,
    });
  }
})
//Get all products API
app.get('/products',async(req,res)=>{
  try{
    const result = await productCollection.find().toArray();
    res.status(200).json(result);
  }catch(error){
    res.status(500).json({
      message: 'Failed to fethc products',
      error: error.message,
    })
  }
})
/// get product api by id
app.get("/products/:id", async (req, res) => {
  try {
    const id = req.params.id;

    // Validate MongoDB ObjectId
    if (!ObjectId.isValid(id)) {
      return res.status(400).json({
        message: "Invalid Product ID",
      });
    }

    // Find product by MongoDB ObjectId
    const product = await productCollection.findOne({
      _id: new ObjectId(id),
    });

    if (!product) {
      return res.status(404).json({
        message: "Product not found",
      });
    }

    res.status(200).json(product);
  } catch (error) {
    res.status(500).json({
      message: "Failed to fetch product",
      error: error.message,
    });
  }
});
//add more product 
app.post("/products/add-more", async(req,res)=>{
  try{
    const extraProductsNames = extraProductsData.map((product)=> product.name);
    const existingProducts = await productCollection.find({name: {$in: extraProductsNames}}).project({name: 1}).toArray();
    const existingNames = existingProducts.map((product)=> product.name);
    const newProducts = extraProductsData.filter((product)=> !existingNames.includes(product.name));
    if (newProducts.length === 0) {
      return res.status(409).json({
        message: "These products have already been added.",
      });
    }

    const result = await productCollection.insertMany(newProducts);

    res.status(201).json({
      message: "Additional products added successfully!",
      insertedCount: result.insertedCount,
    });

  }catch(error){
    res.status(500).json({
      message: "failed to add additional products",
      error: error.message,
    })

  }
})
//NewsLetter Subscriber API

app.post("/subscribers",async(req,res)=>{
  try{
    const {email} = req.body;
    //check email
    if(!email || !email.includes('@')){
      return res.status(400).json({
        message: "Please provide a vaild emaid address",
      })
    }
    //check duplicate email
    const existingSubscriber = await subscriberCollection.findOne({
      email: email.toLowerCase(),
    })
    if(existingSubscriber){
      return res.status(409).json({
        message: "This email is already subscribe!",
      })
    }
    //Insert subscriber
    const result = await subscriberCollection.insertOne({
      email: email.toLowerCase(),
      subscribedAt: new Date(),
    })
    res.status(201).json({
      message: 'Subscribe Successfully!',
      insertId: result.insertId,
    })

  }
  catch(error){
    res.status(500).json({
      message: "Failed to subscribe",
      error: error.message,
    });

  }
})

// Start Server
connectToMongoDB().then(() => {
  app.listen(PORT, () => {
    console.log(`SunCart server running on port ${PORT}`);
  });
});
