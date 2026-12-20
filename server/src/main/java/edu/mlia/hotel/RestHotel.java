package edu.mlia.hotel;
import org.springframework.http.*;
import org.springframework.web.bind.annotation.*;
import java.util.NoSuchElementException;

@RestController
@RequestMapping("/api/bookings")
class RestHotel {
    private final BookingStore store;
    RestHotel(BookingStore store){this.store=store;}
    @PostMapping @ResponseStatus(HttpStatus.CREATED) Booking create(@RequestBody Booking value){return store.create(value);}
    @GetMapping("/{id}") Booking get(@PathVariable long id){return store.get(id);}
    @PutMapping("/{id}") Booking update(@PathVariable long id,@RequestBody Booking value){value.id=id;return store.update(value);}
    @DeleteMapping("/{id}") ResponseEntity<Void> delete(@PathVariable long id){return store.delete(id)?ResponseEntity.noContent().build():ResponseEntity.notFound().build();}
    @ExceptionHandler(NoSuchElementException.class) ResponseEntity<Void> missing(){return ResponseEntity.notFound().build();}
    @ExceptionHandler({IllegalArgumentException.class,java.time.DateTimeException.class}) ResponseEntity<Void> invalid(){return ResponseEntity.badRequest().build();}
}
