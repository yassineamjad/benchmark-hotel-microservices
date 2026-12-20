package edu.mlia.hotel;

import java.time.LocalDate;
import java.util.NoSuchElementException;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Service;

@Service
class BookingStore {
    private final JdbcClient jdbc;
    BookingStore(JdbcClient jdbc){this.jdbc=jdbc;}

    Booking create(Booking request){
        validate(request);
        return write("""
                insert into hotel_bookings(client_id, room_id, start_date, end_date, preferences)
                values (:client,:room,:start,:end,:preferences) returning *
                """,request,false);
    }

    Booking update(Booking request){
        validate(request);
        return write("""
                update hotel_bookings set client_id=:client,room_id=:room,start_date=:start,end_date=:end,
                preferences=:preferences where id=:id returning *
                """,request,true);
    }

    Booking get(long id){
        return jdbc.sql("select * from hotel_bookings where id=:id").param("id",id)
                .query(this::map).optional().orElseThrow(NoSuchElementException::new);
    }

    boolean delete(long id){return jdbc.sql("delete from hotel_bookings where id=:id").param("id",id).update()==1;}

    private Booking write(String sql,Booking input,boolean hasId){
        var query=jdbc.sql(sql).param("client",input.clientId).param("room",input.roomId)
                .param("start",LocalDate.parse(input.startDate)).param("end",LocalDate.parse(input.endDate))
                .param("preferences",input.preferences);
        if(hasId) query.param("id",input.id);
        return query.query(this::map).optional().orElseThrow(NoSuchElementException::new);
    }

    private Booking map(java.sql.ResultSet row,int unused) throws java.sql.SQLException {
        var value=new Booking();
        value.id=row.getLong("id");value.clientId=row.getLong("client_id");value.roomId=row.getLong("room_id");
        value.startDate=row.getString("start_date");value.endDate=row.getString("end_date");value.preferences=row.getString("preferences");
        return value;
    }

    private static void validate(Booking input){
        if(input.clientId<=0||input.roomId<=0||input.preferences==null||input.preferences.length()>105000
                ||!LocalDate.parse(input.startDate).isBefore(LocalDate.parse(input.endDate))) {
            throw new IllegalArgumentException("Réservation invalide.");
        }
    }
}
