import { watch, onMounted, onUnmounted } from 'vue'
import { i18n, type LocaleCode } from '@/i18n'

type Pair = { sw: string; fr: string }

/**
 * Curated exact phrase translations (case-insensitive key lookup) for Admin & Seller pages.
 * Keeps original English text in a WeakMap so EN <-> SW <-> FR switching is 100% lossless.
 */
const EXACT_PHRASES: Record<string, Pair> = {
  // Common buttons & actions
  'refresh': { sw: 'Onyesha upya', fr: 'Actualiser' },
  'refreshing…': { sw: 'Inaonyesha upya…', fr: 'Actualisation…' },
  'loading…': { sw: 'Inapakia…', fr: 'Chargement…' },
  'loading records…': { sw: 'Inapakia rekodi…', fr: 'Chargement…' },
  'saving…': { sw: 'Inahifadhi…', fr: 'Enregistrement…' },
  'sending…': { sw: 'Inatuma…', fr: 'Envoi…' },
  'syncing…': { sw: 'Inasawazisha…', fr: 'Synchronisation…' },
  'creating…': { sw: 'Inaunda…', fr: 'Création…' },
  'save': { sw: 'Hifadhi', fr: 'Enregistrer' },
  'cancel': { sw: 'Ghairi', fr: 'Annuler' },
  'close': { sw: 'Funga', fr: 'Fermer' },
  'confirm': { sw: 'Thibitisha', fr: 'Confirmer' },
  'continue': { sw: 'Endelea', fr: 'Continuer' },
  'back': { sw: 'Rudi', fr: 'Retour' },
  'next': { sw: 'Ifuatayo', fr: 'Suivant' },
  'clear': { sw: 'Futa', fr: 'Effacer' },
  'apply': { sw: 'Tumia', fr: 'Appliquer' },
  'submit': { sw: 'Wasilisha', fr: 'Soumettre' },
  'add': { sw: 'Ongeza', fr: 'Ajouter' },
  'create': { sw: 'Unda', fr: 'Créer' },
  'edit': { sw: 'Hariri', fr: 'Modifier' },
  'view': { sw: 'Angalia', fr: 'Voir' },
  'inspect': { sw: 'Kagua', fr: 'Inspecter' },
  'inspect shares': { sw: 'Kagua migawanyo', fr: 'Voir les parts' },
  'delete': { sw: 'Futa', fr: 'Supprimer' },
  'remove': { sw: 'Ondoa', fr: 'Retirer' },
  'copy': { sw: 'Nakili', fr: 'Copier' },
  'copy share code': { sw: 'Nakili msimbo wa kushiriki', fr: 'Copier le code de partage' },
  'approve': { sw: 'Idhinisha', fr: 'Approuver' },
  'reject': { sw: 'Kataa', fr: 'Rejeter' },
  'resolve': { sw: 'Tatua', fr: 'Résoudre' },
  'complete': { sw: 'Kamilisha', fr: 'Terminer' },
  'hide': { sw: 'Ficha', fr: 'Masquer' },
  'show': { sw: 'Onyesha', fr: 'Afficher' },
  'lock': { sw: 'Funga', fr: 'Verrouiller' },
  'unlock': { sw: 'Fungua', fr: 'Déverrouiller' },
  'publish': { sw: 'Chapisha', fr: 'Publier' },
  'publish event': { sw: 'Chapisha tukio', fr: 'Publier l’événement' },
  'upload new cover': { sw: 'Pakia picha mpya', fr: 'Changer la couverture' },
  'deactivate': { sw: 'Zima', fr: 'Désactiver' },
  'activate': { sw: 'Washa', fr: 'Activer' },
  'verify': { sw: 'Thibitisha', fr: 'Vérifier' },
  'assign': { sw: 'Panga', fr: 'Assigner' },
  'assign me': { sw: 'Nipe mimi', fr: 'M’assigner' },
  'assign driver': { sw: 'Panga dereva', fr: 'Assigner un livreur' },
  'approve driver': { sw: 'Idhinisha dereva', fr: 'Approuver le livreur' },
  'reject driver': { sw: 'Kataa dereva', fr: 'Rejeter le livreur' },
  'export csv': { sw: 'Pakua CSV', fr: 'Exporter CSV' },
  'export': { sw: 'Pakua', fr: 'Exporter' },
  'import csv': { sw: 'Ingiza CSV', fr: 'Importer CSV' },
  'csv template': { sw: 'Kiolezo cha CSV', fr: 'Modèle CSV' },
  'search': { sw: 'Tafuta', fr: 'Rechercher' },
  'search...': { sw: 'Tafuta…', fr: 'Rechercher…' },
  'search…': { sw: 'Tafuta…', fr: 'Rechercher…' },
  'filter': { sw: 'Chuja', fr: 'Filtrer' },
  'sort': { sw: 'Panga', fr: 'Trier' },
  'shortcuts': { sw: 'Njia za mkato', fr: 'Raccourcis' },
  'send': { sw: 'Tuma', fr: 'Envoyer' },
  'send test': { sw: 'Tuma jaribio', fr: 'Envoyer un test' },
  'send note': { sw: 'Tuma maelezo', fr: 'Envoyer la note' },
  'sync now': { sw: 'Sawazisha sasa', fr: 'Synchroniser' },
  'sync all': { sw: 'Sawazisha zote', fr: 'Tout synchroniser' },
  'view offer': { sw: 'Angalia ofa', fr: 'Voir l’offre' },
  'view order details': { sw: 'Angalia maelezo ya oda', fr: 'Voir les détails de la commande' },
  'update status': { sw: 'Sasisha hali', fr: 'Mettre à jour le statut' },
  'update order status': { sw: 'Sasisha hali ya oda', fr: 'Mettre à jour la commande' },
  'save status': { sw: 'Hifadhi hali', fr: 'Enregistrer le statut' },
  'refund order': { sw: 'Rudisha pesa ya oda', fr: 'Rembourser la commande' },
  'confirm refund': { sw: 'Thibitisha kurejesha pesa', fr: 'Confirmer le remboursement' },
  'item received': { sw: 'Bidhaa imepokelewa', fr: 'Article reçu' },
  'process refund': { sw: 'Lipa marejesho', fr: 'Traiter le remboursement' },
  'resolve dispute': { sw: 'Tatua mzozo', fr: 'Résoudre le litige' },
  'save fleet role': { sw: 'Hifadhi nafasi ya gari', fr: 'Enregistrer le rôle flotte' },
  'open seller portal': { sw: 'Fungua lango la muuzaji', fr: 'Ouvrir le portail vendeur' },
  'open seller portal →': { sw: 'Fungua lango la muuzaji →', fr: 'Ouvrir le portail vendeur →' },
  'seller account': { sw: 'Akaunti ya muuzaji', fr: 'Compte vendeur' },
  '+ add package': { sw: '+ Ongeza kifurushi', fr: '+ Ajouter un pack' },
  '+ new event & packages': { sw: '+ Tukio na vifurushi vipya', fr: '+ Nouvel événement & packs' },
  '+ new group order': { sw: '+ Oda mpya ya kikundi', fr: '+ Nouvelle commande groupée' },
  'new group order': { sw: 'Oda mpya ya kikundi', fr: 'Nouvelle commande groupée' },
  'create system admin': { sw: 'Unda Msimamizi Mkuu', fr: 'Créer un administrateur' },
  'create payout': { sw: 'Unda malipo', fr: 'Créer un versement' },
  'edit payout': { sw: 'Hariri malipo', fr: 'Modifier le versement' },
  'create discount': { sw: 'Unda punguzo', fr: 'Créer une remise' },
  'edit discount': { sw: 'Hariri punguzo', fr: 'Modifier la remise' },
  'create code': { sw: 'Unda msimbo', fr: 'Créer un code' },
  'edit code': { sw: 'Hariri msimbo', fr: 'Modifier le code' },
  'create bundle': { sw: 'Unda kifurushi', fr: 'Créer un pack' },
  'edit bundle': { sw: 'Hariri kifurushi', fr: 'Modifier le pack' },
  'create ride promotion': { sw: 'Unda ofa ya usafiri', fr: 'Créer une promo trajet' },
  'create weekly pass': { sw: 'Unda pasi ya wiki', fr: 'Créer un pass hebdomadaire' },
  'edit weekly pass': { sw: 'Hariri pasi ya wiki', fr: 'Modifier le pass hebdomadaire' },
  'add task': { sw: 'Ongeza kazi', fr: 'Ajouter une tâche' },
  'tasks': { sw: 'Kazi', fr: 'Tâches' },
  'note': { sw: 'Maelezo', fr: 'Note' },
  'notes': { sw: 'Maelezo', fr: 'Notes' },
  'add note': { sw: 'Ongeza maelezo', fr: 'Ajouter une note' },
  'add internal note': { sw: 'Ongeza maelezo ya ndani', fr: 'Ajouter une note interne' },
  'check in': { sw: 'Thibitisha tiketi', fr: 'Valider le billet' },
  'check in ticket': { sw: 'Thibitisha tiketi', fr: 'Valider le billet' },

  // Table headers & form labels
  'status': { sw: 'Hali', fr: 'Statut' },
  'actions': { sw: 'Vitendo', fr: 'Actions' },
  'name': { sw: 'Jina', fr: 'Nom' },
  'title': { sw: 'Kichwa', fr: 'Titre' },
  'description': { sw: 'Maelezo', fr: 'Description' },
  'short description': { sw: 'Maelezo mafupi', fr: 'Courte description' },
  'category': { sw: 'Kategoria', fr: 'Catégorie' },
  'type': { sw: 'Aina', fr: 'Type' },
  'kind': { sw: 'Aina', fr: 'Type' },
  'code': { sw: 'Msimbo', fr: 'Code' },
  'slug': { sw: 'Kiungo', fr: 'Slug' },
  'created': { sw: 'Imeundwa', fr: 'Créé' },
  'updated': { sw: 'Imesasishwa', fr: 'Mis à jour' },
  'submitted': { sw: 'Imewasilishwa', fr: 'Soumis' },
  'detected': { sw: 'Imegunduliwa', fr: 'Détecté' },
  'started': { sw: 'Imeanza', fr: 'Début' },
  'finished': { sw: 'Imemaliza', fr: 'Fin' },
  'starts': { sw: 'Inaanza', fr: 'Début' },
  'start': { sw: 'Mwanzo', fr: 'Début' },
  'ends': { sw: 'Inaisha', fr: 'Fin' },
  'end': { sw: 'Mwisho', fr: 'Fin' },
  'until': { sw: 'Hadi', fr: 'Jusqu’au' },
  'expiry': { sw: 'Mwisho wa muda', fr: 'Expiration' },
  'window': { sw: 'Muda', fr: 'Fenêtre' },
  'time window': { sw: 'Muda wa dirisha', fr: 'Créneau' },
  'valid from': { sw: 'Halali kuanzia', fr: 'Valide dès' },
  'valid until': { sw: 'Halali hadi', fr: 'Valide jusqu’au' },
  'searched at': { sw: 'Ilitafutwa', fr: 'Recherché le' },
  'last searched': { sw: 'Ilitafutwa mwisho', fr: 'Dernière recherche' },
  'date': { sw: 'Tarehe', fr: 'Date' },
  'order': { sw: 'Oda', fr: 'Commande' },
  'order #': { sw: 'Oda #', fr: 'N° commande' },
  'orders': { sw: 'Maagizo', fr: 'Commandes' },
  'customer': { sw: 'Mteja', fr: 'Client' },
  'buyer': { sw: 'Mnunuzi', fr: 'Acheteur' },
  'seller': { sw: 'Muuzaji', fr: 'Vendeur' },
  'sellers': { sw: 'Wauzaji', fr: 'Vendeurs' },
  'seller id': { sw: 'ID ya Muuzaji', fr: 'ID vendeur' },
  'shop': { sw: 'Duka', fr: 'Boutique' },
  'store': { sw: 'Duka', fr: 'Boutique' },
  'user': { sw: 'Mtumiaji', fr: 'Utilisateur' },
  'users': { sw: 'Watumiaji', fr: 'Utilisateurs' },
  'user id': { sw: 'ID ya Mtumiaji', fr: 'ID utilisateur' },
  'people': { sw: 'Watu', fr: 'Utilisateurs' },
  'role': { sw: 'Nafasi', fr: 'Rôle' },
  'phone': { sw: 'Simu', fr: 'Téléphone' },
  'email': { sw: 'Barua pepe', fr: 'E-mail' },
  'first name': { sw: 'Jina la kwanza', fr: 'Prénom' },
  'last name': { sw: 'Jina la mwisho', fr: 'Nom' },
  'account': { sw: 'Akaunti', fr: 'Compte' },
  'amount': { sw: 'Kiasi', fr: 'Montant' },
  'total': { sw: 'Jumla', fr: 'Total' },
  'final': { sw: 'Jumla ya mwisho', fr: 'Final' },
  'price': { sw: 'Bei', fr: 'Prix' },
  'currency': { sw: 'Sarafu', fr: 'Devise' },
  'country': { sw: 'Nchi', fr: 'Pays' },
  'symbol': { sw: 'Alama', fr: 'Symbole' },
  'dial code': { sw: 'Msimbo wa simu', fr: 'Indicatif' },
  'method': { sw: 'Njia', fr: 'Méthode' },
  'payment': { sw: 'Malipo', fr: 'Paiement' },
  'reference': { sw: 'Kumbukumbu', fr: 'Référence' },
  'reason': { sw: 'Sababu', fr: 'Raison' },
  'priority': { sw: 'Kipaumbele', fr: 'Priorité' },
  'assignee': { sw: 'Aliyepangiwa', fr: 'Assigné à' },
  'product': { sw: 'Bidhaa', fr: 'Produit' },
  'products': { sw: 'Bidhaa', fr: 'Produits' },
  'location': { sw: 'Eneo', fr: 'Emplacement' },
  'city': { sw: 'Jiji', fr: 'Ville' },
  'venue': { sw: 'Ukumbi', fr: 'Lieu' },
  'distance': { sw: 'Umbali', fr: 'Distance' },
  'verification': { sw: 'Uthibitisho', fr: 'Vérification' },
  'points': { sw: 'Pointi', fr: 'Points' },
  'uses': { sw: 'Matumizi', fr: 'Utilisations' },
  'members': { sw: 'Wanachama', fr: 'Membres' },
  'participants': { sw: 'Washiriki', fr: 'Participants' },
  'progress': { sw: 'Maendeleo', fr: 'Progression' },
  'packages': { sw: 'Vifurushi', fr: 'Packs' },
  'packages & tiers': { sw: 'Vifurushi na tiketi', fr: 'Packs & billets' },
  'event': { sw: 'Tukio', fr: 'Événement' },
  'event & package': { sw: 'Tukio na kifurushi', fr: 'Événement & pack' },
  'split code': { sw: 'Msimbo wa kugawana', fr: 'Code de partage' },
  'paid / total': { sw: 'Imelipwa / Jumla', fr: 'Payé / Total' },
  'driver': { sw: 'Dereva', fr: 'Livreur' },
  'drivers': { sw: 'Madereva', fr: 'Livreurs' },
  'ratings': { sw: 'Ukadiriaji', fr: 'Notes' },
  'delivery': { sw: 'Uwasilishaji', fr: 'Livraison' },
  'delivery & rider': { sw: 'Uwasilishaji na dereva', fr: 'Livraison & livreur' },
  'post-delivery ratings': { sw: 'Ukadiriaji baada ya kufikisha', fr: 'Notes post-livraison' },
  'fulfillment': { sw: 'Utekelezaji', fr: 'Exécution' },
  'fleet role': { sw: 'Aina ya gari', fr: 'Rôle flotte' },
  'energy type': { sw: 'Aina ya nishati', fr: 'Type d’énergie' },
  'ev fleet & energy': { sw: 'Magari ya umeme na nishati', fr: 'Flotte EV & énergie' },
  'zone & destination': { sw: 'Eneo na mwisho', fr: 'Zone & destination' },
  'image': { sw: 'Picha', fr: 'Image' },
  'label': { sw: 'Lebo', fr: 'Étiquette' },
  'optional': { sw: 'Hiari', fr: 'Optionnel' },
  'reward type': { sw: 'Aina ya zawadi', fr: 'Type de récompense' },
  'reward value': { sw: 'Thamani ya zawadi', fr: 'Valeur de récompense' },
  'gross merchandise value': { sw: 'Thamani ya Mauzo (GMV)', fr: 'Volume brut des ventes (GMV)' },
  'gross merchandise value (tzs)': { sw: 'Thamani ya Mauzo (TZS)', fr: 'Volume brut des ventes (TZS)' },
  'average order value': { sw: 'Wastani wa thamani ya oda', fr: 'Panier moyen' },
  'new users': { sw: 'Watumiaji wapya', fr: 'Nouveaux utilisateurs' },

  // Status pills & badges
  'all': { sw: 'Zote', fr: 'Tout' },
  'any': { sw: 'Yoyote', fr: 'Tous' },
  'yes': { sw: 'Ndiyo', fr: 'Oui' },
  'no': { sw: 'Hapana', fr: 'Non' },
  'none': { sw: 'Hakuna', fr: 'Aucun' },
  'active': { sw: 'Hai', fr: 'Actif' },
  'inactive': { sw: 'Haifanyi kazi', fr: 'Inactif' },
  'pending': { sw: 'Inasubiri', fr: 'En attente' },
  'open': { sw: 'Wazi', fr: 'Ouvert' },
  'in progress': { sw: 'Inaendelea', fr: 'En cours' },
  'confirmed': { sw: 'Imethibitishwa', fr: 'Confirmé' },
  'preparing': { sw: 'Inaandaliwa', fr: 'En préparation' },
  'processing': { sw: 'Inashughulikiwa', fr: 'En traitement' },
  'shipped': { sw: 'Imetumwa', fr: 'Expédié' },
  'delivered': { sw: 'Imefikishwa', fr: 'Livré' },
  'completed': { sw: 'Imekamilika', fr: 'Terminé' },
  'cancelled': { sw: 'Imeghairiwa', fr: 'Annulé' },
  'resolved': { sw: 'Imetatuliwa', fr: 'Résolu' },
  'closed': { sw: 'Imefungwa', fr: 'Fermé' },
  'approved': { sw: 'Imeidhinishwa', fr: 'Approuvé' },
  'rejected': { sw: 'Imekataliwa', fr: 'Rejeté' },
  'verified': { sw: 'Imethibitishwa', fr: 'Vérifié' },
  'published': { sw: 'Imechapishwa', fr: 'Publié' },
  'draft': { sw: 'Rasimu', fr: 'Brouillon' },
  'expired': { sw: 'Imeisha muda', fr: 'Expiré' },
  'paid': { sw: 'Imelipwa', fr: 'Payé' },
  'unpaid': { sw: 'Haijalipwa', fr: 'Impayé' },
  'partially paid': { sw: 'Imelipwa sehemu', fr: 'Partiellement payé' },
  'locked': { sw: 'Imefungwa', fr: 'Verrouillé' },
  'featured': { sw: 'Maalum', fr: 'En vedette' },
  'group': { sw: 'Kikundi', fr: 'Groupe' },
  'standard': { sw: 'Kawaida', fr: 'Standard' },

  // Dashboard & Main Page Headings / Subtitles
  'dashboard': { sw: 'Dashibodi', fr: 'Tableau de bord' },
  'admin dashboard': { sw: 'Dashibodi ya Msimamizi', fr: 'Tableau de bord Admin' },
  'superuser dashboard': { sw: 'Dashibodi ya Msimamizi Mkuu', fr: 'Tableau de bord Super-admin' },
  'staff dashboard': { sw: 'Dashibodi ya Wafanyakazi', fr: 'Tableau de bord Équipe' },
  'run the platform from here — workbench, catalog, merchants, and growth. use the left menu hubs to dig deeper.': {
    sw: 'Simamia jukwaa kutoka hapa — kituo cha kazi, katalogi, wafanyabiashara na ukuaji. Tumia menyu ya kushoto kuchimba zaidi.',
    fr: 'Pilotez la plateforme ici — opérations, catalogue, marchands et croissance. Utilisez le menu latéral pour explorer.',
  },
  'needs attention': { sw: 'Inahitaji umakini', fr: 'À traiter' },
  'platform insights': { sw: 'Takwimu za jukwaa', fr: 'Indicateurs plateforme' },
  'users, sellers, products, orders, revenue, and growth.': {
    sw: 'Watumiaji, wauzaji, bidhaa, maagizo, mapato na ukuaji.',
    fr: 'Utilisateurs, vendeurs, produits, commandes, revenus et croissance.',
  },
  'overview': { sw: 'Muhtasari', fr: 'Aperçu' },
  'overview charts': { sw: 'Chati za muhtasari', fr: 'Graphiques d’aperçu' },
  'key platform metrics at a glance.': { sw: 'Vipimo muhimu vya jukwaa kwa muhtasari.', fr: 'Indicateurs clés en un coup d’œil.' },
  'admin shortcuts': { sw: 'Njia za mkato za Msimamizi', fr: 'Raccourcis admin' },
  'jump into the queues and tools you use most.': {
    sw: 'Ingia haraka kwenye foleni na zana unazotumia zaidi.',
    fr: 'Accédez rapidement aux files et outils les plus utilisés.',
  },
  'quick links': { sw: 'Viungo vya haraka', fr: 'Liens rapides' },
  'seller workspace': { sw: 'Sehemu ya Muuzaji', fr: 'Espace vendeur' },
  'continue in the seller portal': { sw: 'Endelea kwenye lango la muuzaji', fr: 'Continuer sur le portail vendeur' },
  'seller tools': { sw: 'Zana za muuzaji', fr: 'Outils vendeur' },
  'everything for your store opens in the biz portal.': {
    sw: 'Kila kitu cha duka lako hufunguka kwenye lango la biashara.',
    fr: 'Tout pour votre boutique s’ouvre sur le portail pro.',
  },
  'monitor live orders, advance fulfillment steps, or issue refunds with clear customer and payment context.': {
    sw: 'Fuatilia maagizo yanayoendelea, hatua za uwasilishaji, au rudisha malipo kwa uwazi.',
    fr: 'Suivez les commandes en direct, gérez les livraisons ou effectuez des remboursements.',
  },
  'no orders match this filter': { sw: 'Hakuna oda zinazolingana na kichujio hiki', fr: 'Aucune commande pour ce filtre' },
  'group orders': { sw: 'Oda za Vikundi', fr: 'Commandes groupées' },
  'shared group carts where friends order together. carts without a merchant or created by staff automatically fall under kkooapp store.': {
    sw: 'Vikapu vya pamoja ambapo marafiki huagiza pamoja. Vikapu visivyo na muuzaji au vilivyoundwa na wafanyakazi huangukia chini ya KkooApp Store.',
    fr: 'Paniers partagés entre amis. Sans marchand ou créés par le staff, ils relèvent automatiquement de KkooApp Store.',
  },
  'no group orders yet': { sw: 'Hakuna oda za vikundi bado', fr: 'Aucune commande groupée pour le moment' },
  'disputes': { sw: 'Mizozo', fr: 'Litiges' },
  'review buyer order issues and rider payment claims with full complaint text, delivery proof, ratings, and evidence before recording a resolution.': {
    sw: 'Kagua malalamiko ya wanunuzi na madai ya madereva ukiwa na maelezo kamili, uthibitisho wa kufikisha, ukadiriaji na ushahidi kabla ya kutoa uamuzi.',
    fr: 'Examinez les réclamations clients et livreurs avec le détail complet, preuves de livraison et notes avant de statuer.',
  },
  'no disputes found': { sw: 'Hakuna mizozo iliyopatikana', fr: 'Aucun litige trouvé' },
  'order details': { sw: 'Maelezo ya oda', fr: 'Détails de la commande' },
  'choose resolution outcome': { sw: 'Chagua uamuzi wa suluhu', fr: 'Choisir la résolution' },
  'buyer rated rider': { sw: 'Mnunuzi alikadiria dereva', fr: 'L’acheteur a noté le livreur' },
  'rider rated buyer': { sw: 'Dereva alikadiria mnunuzi', fr: 'Le livreur a noté l’acheteur' },
  'pending dispatch queue': { sw: 'Foleni ya Maagizo Yanayosubiri Dereva', fr: 'File d’attente de dispatch' },
  'orders ready for delivery that do not yet have a driver assigned. assign an active driver manually or batch them in the ml wave planner above.': {
    sw: 'Maagizo yaliyo tayari kufikishwa ambayo bado hayajapangiwa dereva. Mpangie dereva mwenyewe au yaunganishe kwenye mpango wa safari za umeme.',
    fr: 'Commandes prêtes sans livreur assigné. Assignez un livreur manuellement ou regroupez-les dans le planificateur.',
  },
  'all orders are dispatched': { sw: 'Maagizo yote yameshapangiwa dereva', fr: 'Toutes les commandes sont assignées' },
  'drivers & owned ev fleet': { sw: 'Madereva na Magari ya Umeme ya KkooApp', fr: 'Livreurs & flotte EV' },
  'verify drivers, review delivery ratings, assign kkoo owned ev fleet roles, and monitor availability.': {
    sw: 'Thibitisha madereva, kagua ukadiriaji wa uwasilishaji, panga nafasi za magari ya umeme na fuatilia upatikanaji.',
    fr: 'Vérifiez les livreurs, consultez leurs notes, attribuez la flotte EV et suivez la disponibilité.',
  },
  'no drivers match this filter': { sw: 'Hakuna madereva wanaolingana na kichujio hiki', fr: 'Aucun livreur pour ce filtre' },
  'discover events & group packages': { sw: 'Matukio ya Discover na Vifurushi vya Vikundi', fr: 'Événements Discover & Packs Groupe' },
  'publish concerts, festivals, and group packages (vip tables, squad passes) with built-in bill splitting for buyers.': {
    sw: 'Chapisha matamasha, sherehe na vifurushi vya vikundi (meza za VIP, tiketi za kundi) vyenye kugawana bili kwa wanunuzi.',
    fr: 'Publiez concerts, festivals et packs de groupe (tables VIP, pass amis) avec partage de facture intégré.',
  },
  'no events yet': { sw: 'Hakuna matukio bado', fr: 'Aucun événement pour le moment' },
  'split ticket bills': { sw: 'Bili za Kugawana Tiketi', fr: 'Factures de billets partagées' },
  'live group ticket splits where friends pay their own share before the event passes are issued.': {
    sw: 'Bili za vikundi ambapo marafiki hulipa sehemu yao kabla ya tiketi rasmi kutolewa.',
    fr: 'Partages en direct où chaque ami paie sa part avant l’émission des billets.',
  },
  'no split ticket bills yet': { sw: 'Hakuna bili za kugawana tiketi bado', fr: 'Aucun partage de billets pour le moment' },
  'add discover event & packages': { sw: 'Ongeza Tukio na Vifurushi', fr: 'Ajouter un événement & packs' },
  'gate ticket check-in': { sw: 'Uthibitishaji wa Tiketi Mlangoni', fr: 'Contrôle des billets à l’entrée' },
  'returns': { sw: 'Marejesho', fr: 'Retours' },
  'redemptions': { sw: 'Ubadilishaji wa Pointi', fr: 'Échanges de points' },
  'payouts': { sw: 'Malipo', fr: 'Versements' },
  'deletion requests': { sw: 'Maombi ya Kufuta Akaunti', fr: 'Demandes de suppression' },
  'verify documents': { sw: 'Thibitisha Nyaraka', fr: 'Vérifier les documents' },
  'nothing to review': { sw: 'Hakuna cha kukagua', fr: 'Rien à vérifier' },
  'document preview': { sw: 'Hakiki ya hati', fr: 'Aperçu du document' },
  'businesses': { sw: 'Biashara', fr: 'Entreprises' },
  'follow-ups': { sw: 'Ufuatiliaji', fr: 'Suivis' },
  'flash sales': { sw: 'Mauzo ya Haraka', fr: 'Ventes flash' },
  'discount promotions': { sw: 'Promosheni za Punguzo', fr: 'Promotions & remises' },
  'promotion bundles': { sw: 'Vifurushi vya Promosheni', fr: 'Packs promotionnels' },
  'delivery fee discounts': { sw: 'Punguzo la Gharama ya Usafiri', fr: 'Remises frais de livraison' },
  'weekly pass (admin)': { sw: 'Pasi ya Wiki (Msimamizi)', fr: 'Pass hebdomadaire (Admin)' },
  'machine learning insights': { sw: 'Uchambuzi wa AI / ML', fr: 'Analyses IA / ML' },
  'investor analytics': { sw: 'Takwimu za Wawekezaji', fr: 'Analytiques investisseurs' },
  'search log & missing keywords': { sw: 'Kumbukumbu ya Utafutaji na Maneno Yasiyopo', fr: 'Journal de recherche & mots-clés manquants' },
  'kkoo maps — community places': { sw: 'Ramani za Kkoo — Maeneo ya Jamii', fr: 'Cartes Kkoo — Lieux communautaires' },
  'my orders / sales': { sw: 'Maagizo / Mauzo Yangu', fr: 'Mes commandes / ventes' },
  'invoicing': { sw: 'Ankara', fr: 'Facturation' },
  'shop offers': { sw: 'Ofa za Duka', fr: 'Offres boutique' },
  'referral & rewards': { sw: 'Rufaa na Zawadi', fr: 'Parrainage & récompenses' },
  'back to users': { sw: 'Rudi kwa watumiaji', fr: 'Retour aux utilisateurs' },
  'back to orders': { sw: 'Rudi kwa maagizo', fr: 'Retour aux commandes' },
  'back to returns': { sw: 'Rudi kwa marejesho', fr: 'Retour aux retours' },
}

type PatternRule = {
  re: RegExp
  sw: (...groups: string[]) => string
  fr: (...groups: string[]) => string
}

const PATTERN_RULES: PatternRule[] = [
  {
    re: /^Showing (\d+) ([a-z-]+)\(s\)$/i,
    sw: (n) => `Inaonyesha rekodi ${n}`,
    fr: (n) => `${n} élément(s) affiché(s)`,
  },
  {
    re: /^Waiting (.+)$/i,
    sw: (t) => `Inasubiri · ${t}`,
    fr: (t) => `En attente · ${t}`,
  },
  {
    re: /^Opened (.+)$/i,
    sw: (t) => `Ilifunguliwa · ${t}`,
    fr: (t) => `Ouvert · ${t}`,
  },
  {
    re: /^Last updated:\s*(.+)$/i,
    sw: (t) => `Ilisasishwa mwisho: ${t}`,
    fr: (t) => `Dernière mise à jour : ${t}`,
  },
  {
    re: /^Report date:\s*(.+)$/i,
    sw: (t) => `Tarehe ya ripoti: ${t}`,
    fr: (t) => `Date du rapport : ${t}`,
  },
  {
    re: /^Group from (.+)$/i,
    sw: (p) => `Kikundi kuanzia ${p}`,
    fr: (p) => `Groupe dès ${p}`,
  },
  {
    re: /^(\d+) tier\(s\)$/i,
    sw: (n) => `Aina ${n} za tiketi`,
    fr: (n) => `${n} catégorie(s)`,
  },
  {
    re: /^(\d+) Group package\(s\)$/i,
    sw: (n) => `Vifurushi ${n} vya vikundi`,
    fr: (n) => `${n} pack(s) groupe`,
  },
  {
    re: /^(\d+)\/(\d+) paid$/i,
    sw: (a, b) => `${a}/${b} wamelipa`,
    fr: (a, b) => `${a}/${b} payés`,
  },
  {
    re: /^(\d+) people$/i,
    sw: (n) => `Watu ${n}`,
    fr: (n) => `${n} personnes`,
  },
  {
    re: /^Assign Driver — (.+)$/i,
    sw: (o) => `Panga Dereva — ${o}`,
    fr: (o) => `Assigner un livreur — ${o}`,
  },
  {
    re: /^Split Bill (.+)$/i,
    sw: (c) => `Kugawana Bili ${c}`,
    fr: (c) => `Partage de facture ${c}`,
  },
  {
    re: /^Add Package \/ Tier — (.+)$/i,
    sw: (e) => `Ongeza Kifurushi / Tiketi — ${e}`,
    fr: (e) => `Ajouter un pack / billet — ${e}`,
  },
  {
    re: /^Go to (.+)$/i,
    sw: (x) => `Nenda: ${x}`,
    fr: (x) => `Aller à : ${x}`,
  },
]

const SKIP_TAGS = new Set(['SCRIPT', 'STYLE', 'CODE', 'PRE', 'KBD', 'TEXTAREA', 'NOSCRIPT', 'SVG'])

const originalTextMap = new WeakMap<Text, string>()
const lastAppliedTextMap = new WeakMap<Text, string>()
const originalAttrMap = new WeakMap<Element, Record<string, string>>()
const lastAppliedAttrMap = new WeakMap<Element, Record<string, string>>()

function translateString(raw: string, lang: LocaleCode): string {
  if (lang === 'en') return raw
  const match = raw.match(/^(\s*)([\s\S]*?)(\s*)$/)
  if (!match) return raw
  const [, lead, core, trail] = match
  if (!core || core.length > 260) return raw

  const exact = EXACT_PHRASES[core.toLowerCase()]
  if (exact) {
    return `${lead}${exact[lang]}${trail}`
  }

  for (const rule of PATTERN_RULES) {
    const m = core.match(rule.re)
    if (m) {
      const translated = lang === 'sw' ? rule.sw(...m.slice(1)) : rule.fr(...m.slice(1))
      return `${lead}${translated}${trail}`
    }
  }
  return raw
}

function isSkippedElement(el: Element | null): boolean {
  let cur: Element | null = el
  while (cur) {
    if (SKIP_TAGS.has(cur.tagName)) return true
    if (cur.hasAttribute('data-no-translate') || cur.classList.contains('no-translate')) return true
    cur = cur.parentElement
  }
  return false
}

function processTextNode(node: Text, lang: LocaleCode): void {
  if (!node.parentElement || isSkippedElement(node.parentElement)) return
  const current = node.nodeValue ?? ''
  if (!current.trim()) return

  const lastApplied = lastAppliedTextMap.get(node)
  let source = originalTextMap.get(node)
  if (source === undefined || (lastApplied !== undefined && current !== lastApplied && current !== source)) {
    source = current
    originalTextMap.set(node, source)
  }

  const next = lang === 'en' ? source : translateString(source, lang)
  if (next !== current) {
    lastAppliedTextMap.set(node, next)
    node.nodeValue = next
  } else {
    lastAppliedTextMap.set(node, current)
  }
}

const TRANSLATABLE_ATTRS = ['placeholder', 'aria-label'] as const

function processElementAttrs(el: Element, lang: LocaleCode): void {
  if (isSkippedElement(el)) return
  let orig = originalAttrMap.get(el)
  let last = lastAppliedAttrMap.get(el)
  for (const attr of TRANSLATABLE_ATTRS) {
    if (!el.hasAttribute(attr)) continue
    const val = el.getAttribute(attr) ?? ''
    if (!val.trim()) continue
    if (!orig) {
      orig = {}
      originalAttrMap.set(el, orig)
    }
    if (!last) {
      last = {}
      lastAppliedAttrMap.set(el, last)
    }
    if (orig[attr] === undefined || (last[attr] !== undefined && val !== last[attr] && val !== orig[attr])) {
      orig[attr] = val
    }
    const next = lang === 'en' ? orig[attr] : translateString(orig[attr], lang)
    if (next !== val) {
      last[attr] = next
      el.setAttribute(attr, next)
    } else {
      last[attr] = val
    }
  }
}

function translateSubtree(root: Node, lang: LocaleCode): void {
  if (root.nodeType === Node.TEXT_NODE) {
    processTextNode(root as Text, lang)
    return
  }
  if (root.nodeType !== Node.ELEMENT_NODE) return
  const rootEl = root as Element
  if (isSkippedElement(rootEl)) return

  processElementAttrs(rootEl, lang)

  const walker = document.createTreeWalker(rootEl, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT)
  let cur: Node | null = walker.nextNode()
  while (cur) {
    if (cur.nodeType === Node.TEXT_NODE) {
      processTextNode(cur as Text, lang)
    } else if (cur.nodeType === Node.ELEMENT_NODE) {
      processElementAttrs(cur as Element, lang)
    }
    cur = walker.nextNode()
  }
}

function activeLang(): LocaleCode {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const loc = (i18n.global as any).locale
  const v = typeof loc === 'object' && loc && 'value' in loc ? String(loc.value) : String(loc ?? 'en')
  return v === 'sw' || v === 'fr' ? v : 'en'
}

/**
 * Mounts a lossless reactive DOM phrase translator on document.body so all Admin & Seller
 * views (including modals, tabs, and async tables) translate immediately on locale change.
 */
export function useAutoPageTranslate(): void {
  let observer: MutationObserver | null = null
  let rafId: number | null = null
  let applying = false

  const applyAll = () => {
    if (typeof document === 'undefined' || !document.body) return
    applying = true
    try {
      const lang = activeLang()
      const main = document.getElementById('main-content')
      if (main) translateSubtree(main, lang)
      // Also translate modal portals and auth/full-page roots outside #main-content
      document.querySelectorAll('.modal, .b-modal, .offcanvas, .auth-page, .account-pages').forEach((el) => {
        translateSubtree(el, lang)
      })
    } finally {
      applying = false
    }
  }

  const scheduleApply = () => {
    if (rafId !== null) return
    rafId = window.requestAnimationFrame(() => {
      rafId = null
      applyAll()
    })
  }

  // Watch Vue-i18n global locale reactively
  watch(
    () => activeLang(),
    () => {
      scheduleApply()
    },
  )

  onMounted(() => {
    applyAll()
    observer = new MutationObserver((mutations) => {
      if (applying) return
      if (activeLang() === 'en') return
      let relevant = false
      for (const m of mutations) {
        if (m.type === 'childList' && (m.addedNodes.length > 0)) {
          relevant = true
          break
        }
        if (m.type === 'characterData') {
          relevant = true
          break
        }
      }
      if (relevant) scheduleApply()
    })
    observer.observe(document.body, {
      childList: true,
      subtree: true,
      characterData: true,
    })
  })

  onUnmounted(() => {
    observer?.disconnect()
    observer = null
    if (rafId !== null) {
      window.cancelAnimationFrame(rafId)
      rafId = null
    }
  })
}
