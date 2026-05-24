import knex from "knex";
import knexConfig from "../../knexfile.js";

// Create a connection to the database
export default knex(knexConfig);