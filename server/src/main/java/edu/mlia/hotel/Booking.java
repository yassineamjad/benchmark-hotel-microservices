package edu.mlia.hotel;

import jakarta.xml.bind.annotation.XmlAccessType;
import jakarta.xml.bind.annotation.XmlAccessorType;
import jakarta.xml.bind.annotation.XmlRootElement;

@XmlRootElement
@XmlAccessorType(XmlAccessType.FIELD)
public class Booking {
    public long id;
    public long clientId;
    public long roomId;
    public String startDate;
    public String endDate;
    public String preferences;
}
