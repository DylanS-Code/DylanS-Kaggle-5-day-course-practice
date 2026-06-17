# 🚀 BigQuery Release Hub

Un tableau de bord web moderne et élégant construit avec Python Flask et du code Vanilla (HTML, CSS et JavaScript). Il permet de suivre, rechercher, trier et partager facilement les dernières notes de version de **Google Cloud BigQuery**.

---

## 🏗️ Architecture du Projet

```mermaid
graph TD
    A[Flux XML Google Cloud] -->|Récupération XML| B[Serveur Flask app.py]
    B -->|Découpage H3 via BeautifulSoup| C[Analyseur de Flux]
    C -->|Génération de l'API JSON| D[API locale: /api/updates]
    D -->|Appel Fetch Asynchrone| E[JavaScript app.js]
    E -->|Affichage Dynamique et Filtres| F[Interface Dashboard]
    F -->|Action Partager| G[Tiroir de Composition X / Twitter]
    G -->|Lien d'intention Web| H[Partage sur X]
```

---

## 📁 Structure du Projet

L'ensemble des fichiers est structuré de la manière suivante :

*   [app.py](file:///Users/dylansansas/Desktop/PERSONAL%20FILES/Dylan/KAGGLE%20AI%20AGENT%20COURSE/agy-cli-projects/app.py) : Script principal Flask gérant le serveur web, le cache en mémoire (5 minutes) et le parseur XML.
*   [requirements.txt](file:///Users/dylansansas/Desktop/PERSONAL%20FILES/Dylan/KAGGLE%20AI%20AGENT%20COURSE/agy-cli-projects/requirements.txt) : Dépendances Python (`Flask` et `beautifulsoup4`).
*   [templates/index.html](file:///Users/dylansansas/Desktop/PERSONAL%20FILES/Dylan/KAGGLE%20AI%20AGENT%20COURSE/agy-cli-projects/templates/index.html) : Structure HTML du tableau de bord et du tiroir latéral.
*   [static/css/style.css](file:///Users/dylansansas/Desktop/PERSONAL%20FILES/Dylan/KAGGLE%20AI%20AGENT%20COURSE/agy-cli-projects/static/css/style.css) : Styles CSS personnalisés incluant le thème sombre, les dégradés néons et les animations d'attente (squelettes de chargement).
*   [static/js/app.js](file:///Users/dylansansas/Desktop/PERSONAL%20FILES/Dylan/KAGGLE%20AI%20AGENT%20COURSE/agy-cli-projects/static/js/app.js) : Contrôleur client gérant le chargement asynchrone des données, les filtres de recherche et le compositeur interactif pour X.
*   [.gitignore](file:///Users/dylansansas/Desktop/PERSONAL%20FILES/Dylan/KAGGLE%20AI%20AGENT%20COURSE/agy-cli-projects/.gitignore) : Exclut les environnements virtuels, les caches temporaires de Python et les configurations d'éditeurs (VS Code, Mac OS, etc.).

---

## ⭐ Fonctionnalités Principales

*   **Découpage Fin des Notes de Version** : Le parseur découpe les annonces journalières à chaque balise `<h3>` pour générer des cartes indépendantes et plus faciles à lire.
*   **Mise en cache intelligente** : Les données du flux XML sont conservées en mémoire pendant 5 minutes. En cas d'indisponibilité du site de Google, l'application utilise automatiquement les données en cache et affiche un message d'avertissement.
*   **Recherche et Catégorisation** : Barre de recherche par mot-clé et filtres de catégories par badges colorés :
    *   🟢 **Features** (Fonctionnalités)
    *   🔵 **Announcements** (Annonces)
    *   🟡 **Issues** (Problèmes connus)
    *   🔴 **Breaking** (Changements majeurs)
*   **Tiroir de partage Twitter/X** :
    *   Pré-remplissage automatique des informations de la carte sélectionnée.
    *   Sélection dynamique de hashtags (cliquer pour activer/désactiver).
    *   Indicateur visuel circulaire interactif et compteur pour la limite des 280 caractères de Twitter.

---

## 🚀 Comment lancer le projet localement ?

### 1. Prérequis
Assurez-vous d'avoir Python 3 installé sur votre machine.

### 2. Installation des dépendances
Installez les bibliothèques requises :
```bash
pip3 install -r requirements.txt
```

### 3. Démarrage du serveur
Exécutez le script d'application :
```bash
python3 app.py
```
Le serveur sera alors accessible à l'adresse suivante : **[http://127.0.0.1:5000](http://127.0.0.1:5000)**.

---

## 📡 Spécification de l'API

L'application expose un endpoint JSON public :

*   **URL** : `/api/updates`
*   **Méthode** : `GET`
*   **Paramètres optionnels** : `refresh=true` (force le serveur à ignorer le cache et re-télécharger le flux XML de Google).
*   **Format de réponse** :
```json
{
  "status": "success",
  "updates": [
    {
      "id": "tag:google.com,2016:bigquery-release-notes#June_16_2026#0",
      "date": "June 16, 2026",
      "updated": "2026-06-16T12:00:00Z",
      "type": "Feature",
      "html": "<p>Description HTML...</p>",
      "text": "Description brute textuelle..."
    }
  ]
}
```
