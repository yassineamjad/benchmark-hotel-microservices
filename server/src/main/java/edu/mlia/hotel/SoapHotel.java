package edu.mlia.hotel;

import jakarta.jws.*;
import org.apache.cxf.Bus;
import org.apache.cxf.jaxws.EndpointImpl;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.stereotype.Component;

@Component
@WebService(targetNamespace="urn:mliaedu:hotel")
public class SoapHotel {
    private final BookingStore store;
    SoapHotel(BookingStore store){this.store=store;}
    @WebMethod public Booking create(@WebParam(name="booking") Booking request){return store.create(request);}
    @WebMethod public Booking read(@WebParam(name="id") long id){return store.get(id);}
    @WebMethod public Booking update(@WebParam(name="booking") Booking request){return store.update(request);}
    @WebMethod public boolean delete(@WebParam(name="id") long id){return store.delete(id);}
}

@Configuration
class SoapConfig {
    @Bean EndpointImpl hotelSoap(Bus bus,SoapHotel soap) {
        var endpoint=new EndpointImpl(bus,soap);
        endpoint.publish("/hotel");
        return endpoint;
    }
}
