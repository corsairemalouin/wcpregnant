package org.manu.wcpregnant.bdd.dao;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
@Entity
@Table(name = "localisation", indexes = {
        @Index(name = "idx_localisation_latitude", columnList = "latitude"),
        @Index(name = "idx_localisation_longitude", columnList = "longitude")
})
public class GeoPositionDAO {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id", nullable = false)
    private Long id;

    Double latitude;
    Double longitude;

}