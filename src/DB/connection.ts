import { connect } from "mongoose";
import { DB_URL } from "../config/config.service.js";

async function testDBConnection() {
  try {
    await connect(DB_URL);
    console.log("DB Connected");
  } catch (error) {
    console.log("DB Connection Failed", error);
  }
}

export default testDBConnection;
