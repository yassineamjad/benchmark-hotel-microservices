# Étude de Cas : Analyse Scalabilité/Performance des APIs Modernes à travers un Cas Réel de Gestion d’Hôtel

Ouvrez le lab 182. Les quatre variantes utilisent le même schéma et les mêmes opérations PostgreSQL. Le serveur Java expose REST, SOAP et gRPC sur la boucle locale. Le serveur Apollo expose les mêmes opérations en GraphQL.

1. Exportez `HOTEL_DB_PASSWORD` puis lancez `docker compose up -d --wait`.
2. Dans un terminal, lancez `mvn -f server/pom.xml spring-boot:run`. Le schéma initialise le client et la chambre fictifs numéro 1.
3. Dans un autre terminal, lancez `npm ci` puis `npm run graphql`. `npm run ui` ouvre le client React pour vérifier manuellement le CRUD.
4. Lancez `npm run bench -- 10 100 1`. Répétez pour 10, 100, 500 et 1 000 workers, avec 1, 10 et 100 KiB. Enregistrez le CSV avec `node benchmark.mjs ... > results/nom.csv`.

Le tableau contient les médianes, les p95, le débit et les erreurs pour chaque opération. Comparez les mesures recueillies sur la même machine, dans les mêmes conditions. `/actuator/prometheus` sur le port 18182 fournit les métriques JVM et HTTP. Un test de capacité contrôlé doit isoler chaque transport, fixer un budget CPU/RAM commun et collecter aussi les métriques du processus Node et de PostgreSQL.
