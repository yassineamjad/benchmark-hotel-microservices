import { ApolloServer } from '@apollo/server';
import { startStandaloneServer } from '@apollo/server/standalone';
import { GraphQLError } from 'graphql';
import pg from 'pg';

const pool = new pg.Pool({ host: '127.0.0.1', port: 18432, database: 'hotel', user: 'hotel',
  password: process.env.HOTEL_DB_PASSWORD, max: 16 });
const typeDefs = `
  type Booking { id: ID!, clientId: ID!, roomId: ID!, startDate: String!, endDate: String!, preferences: String! }
  input BookingInput { clientId: ID!, roomId: ID!, startDate: String!, endDate: String!, preferences: String! }
  type Query { booking(id: ID!): Booking! }
  type Mutation { create(input: BookingInput!): Booking!, update(id: ID!, input: BookingInput!): Booking!, delete(id: ID!): Boolean! }
`;
function queryInput(input) {
  if (!/^\d+$/.test(input.clientId) || !/^\d+$/.test(input.roomId) ||
      !/^\d{4}-\d{2}-\d{2}$/.test(input.startDate) || !/^\d{4}-\d{2}-\d{2}$/.test(input.endDate) ||
      input.startDate >= input.endDate || input.preferences.length > 105000) {
    throw new GraphQLError('Réservation invalide.',{extensions:{code:'BAD_USER_INPUT'}});
  }
  return [input.clientId,input.roomId,input.startDate,input.endDate,input.preferences];
}
async function one(query, params) {
  const {rows:[row]} = await pool.query(query, params);
  if(!row) throw new GraphQLError('Réservation introuvable.',{extensions:{code:'NOT_FOUND'}});
  const date = value => value.toISOString().slice(0,10);
  return {id:row.id,clientId:row.client_id,roomId:row.room_id,startDate:date(row.start_date),
    endDate:date(row.end_date),preferences:row.preferences};
}
const server = new ApolloServer({ typeDefs, resolvers: {
  Query:{booking:(_, {id})=>one('select * from hotel_bookings where id=$1',[id])},
  Mutation:{
    create:(_, {input})=>one('insert into hotel_bookings(client_id,room_id,start_date,end_date,preferences) values($1,$2,$3,$4,$5) returning *',queryInput(input)),
    update:(_, {id,input})=>one('update hotel_bookings set client_id=$1,room_id=$2,start_date=$3,end_date=$4,preferences=$5 where id=$6 returning *',[...queryInput(input),id]),
    delete:async (_, {id})=>(await pool.query('delete from hotel_bookings where id=$1',[id])).rowCount===1,
  },
}});
const {url}=await startStandaloneServer(server,{listen:{host:'127.0.0.1',port:18183}});
console.log(url);
