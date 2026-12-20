package edu.mlia.hotel;

import edu.mlia.hotel.proto.BookingId;
import edu.mlia.hotel.proto.HotelServiceGrpc;
import edu.mlia.hotel.proto.Removed;
import io.grpc.Status;
import io.grpc.stub.StreamObserver;
import java.time.DateTimeException;
import java.util.NoSuchElementException;
import java.util.function.Supplier;
import net.devh.boot.grpc.server.service.GrpcService;

@GrpcService
class GrpcHotel extends HotelServiceGrpc.HotelServiceImplBase {
    private final BookingStore store;
    GrpcHotel(BookingStore store){this.store=store;}

    @Override public void create(edu.mlia.hotel.proto.Booking request,StreamObserver<edu.mlia.hotel.proto.Booking> stream){send(stream,()->reply(store.create(request(request))));}
    @Override public void read(BookingId request,StreamObserver<edu.mlia.hotel.proto.Booking> stream){send(stream,()->reply(store.get(request.getId())));}
    @Override public void update(edu.mlia.hotel.proto.Booking request,StreamObserver<edu.mlia.hotel.proto.Booking> stream){send(stream,()->reply(store.update(request(request))));}
    @Override public void delete(BookingId request,StreamObserver<Removed> stream){send(stream,()->Removed.newBuilder().setDeleted(store.delete(request.getId())).build());}

    private static <T> void send(StreamObserver<T> stream,Supplier<T> operation) {
        try {stream.onNext(operation.get());stream.onCompleted();}
        catch(NoSuchElementException failure){stream.onError(Status.NOT_FOUND.asRuntimeException());}
        catch(IllegalArgumentException|DateTimeException failure){stream.onError(Status.INVALID_ARGUMENT.asRuntimeException());}
    }

    private static Booking request(edu.mlia.hotel.proto.Booking request){
        var value=new Booking();
        value.id=request.getId();value.clientId=request.getClientId();value.roomId=request.getRoomId();
        value.startDate=request.getStartDate();value.endDate=request.getEndDate();value.preferences=request.getPreferences();
        return value;
    }

    private static edu.mlia.hotel.proto.Booking reply(Booking value){
        return edu.mlia.hotel.proto.Booking.newBuilder().setId(value.id).setClientId(value.clientId).setRoomId(value.roomId)
                .setStartDate(value.startDate).setEndDate(value.endDate).setPreferences(value.preferences).build();
    }
}
