---
layout: page
title: Landschapslijn Oud Meer
permalink: /adoptiegebied/landschapslijn/
subtitle: Zeven boringen en een podzolwandje, van west naar oost door ons adoptiegebied
---

{% assign ll = site.data.landschapslijn %}

Een **landschapslijn** (of transect) is een lijn door het landschap waarlangs je laat zien hoe bodem, water, planten en dieren met elkaar samenhangen. Met ons groepje, Henriëtte, Anouk, Christiaan, Ron en ik, maken we er een door het [Oud Meer]({{ '/adoptiegebied/' | relative_url }}). Op **25 november 2026** hebben we geboord. Op **16 december** presenteren we de lijn als poster.

<p class="ll-actie">
  <a class="ll-knop" href="{{ '/adoptiegebied/landschapslijn/3d/' | relative_url }}">Bekijk in 3D →</a>
</p>

## Kaart en hoogteprofiel

De lijn loopt van punt {{ ll.lijn.van | escape }} in het westen naar punt {{ ll.lijn.tot | escape }} in het oosten: hemelsbreed {{ ll.lijn.lengte_m }} meter. Het reliëf komt uit het Actueel Hoogtebestand Nederland (AHN).

<figure class="ll-figuur">
  <div id="ll-kaart" class="ll-kaart" data-terrein="{{ '/assets/data/oud-meer-terrein.json' | relative_url }}">Kaart laden…</div>
  <figcaption>Boorpunten op het AHN-reliëf: licht is hoog, groen is laag, blauw is open water. ◆ = podzolwandje.</figcaption>
</figure>

<figure class="ll-figuur">
  <div id="ll-profiel" class="ll-profiel"></div>
  <figcaption>Het echte terrein langs de route van punt naar punt, met de gemeten waterstanden. De hoogte is sterk overdreven: tussen het hoogste en het laagste boorpunt zit maar 1,21 meter.</figcaption>
</figure>

## Bodemprofiel langs de lijn

Hieronder staan alle boringen naast elkaar, met de lagen onder het maaiveld. Zo zie je in één beeld hoe het van west naar oost van hoog en droog naar laag en nat gaat. De grenzen zijn bij benadering, afgelezen van de boorfoto's. De kleuren horen bij de bodemlagen; dezelfde kleuren zie je in de 3D.

<figure class="ll-figuur">
  <div id="ll-bodemprofiel" class="ll-profiel"></div>
  <figcaption>De boringen op hun plek langs de lijn. De blauwe streep is het gemeten water in het boorgat (punt 4 en 7). Bij de natte punten stopten we op het water en bereikten we het gele dekzand niet. De hoogte is sterk overdreven.</figcaption>
</figure>

## Per punt

Van west naar oost. De afstand is gemeten langs de rechte lijn van punt {{ ll.lijn.van | escape }} naar punt {{ ll.lijn.tot | escape }}.

<div class="ll-punten">
{% for p in ll.punten %}
  <article class="ll-punt{% if p.soort == 'wandje' %} ll-punt--wandje{% endif %}" id="punt-{{ p.punt | slugify }}">
    <header class="ll-punt__kop">
      <span class="ll-punt__nr">{{ p.punt | escape }}</span>
      <div>
        <h3>{% if p.soort == 'wandje' %}Podzolwandje{% else %}Boring {{ p.punt | escape }}{% endif %}</h3>
        <p>{{ p.afstand_m }} m langs de lijn{% if p.naast_lijn_m > 5 %}, {{ p.naast_lijn_m }} m {{ p.naast_kant | escape }}{% endif %} · {{ p.hoogte_AHN_m_NAP | round: 2 | replace: '.', ',' }} m NAP · <a href="{{ '/adoptiegebied/landschapslijn/3d/' | relative_url }}#punt-{{ p.punt | slugify }}">in 3D</a></p>
      </div>
    </header>
    <div class="ll-punt__body">
      {% comment %}Diepteschaal per boring: tot de diepste laag of het water, naar boven op 10 cm. In de template berekend zodat het niet van de plugin afhangt.{% endcomment %}
      {% assign diep = p.lagen | map: 'tot_cm' | sort | last %}
      {% unless diep %}{% assign diep = 120 %}{% endunless %}
      {% if p.water_cm_onder_maaiveld and p.water_cm_onder_maaiveld > diep %}{% assign diep = p.water_cm_onder_maaiveld %}{% endif %}
      {% assign diep = diep | plus: 9 | divided_by: 10 | times: 10 %}
      <div class="ll-kern" aria-label="Bodemlagen tot {{ diep }} cm">
        {% for l in p.lagen %}
        <div class="ll-kern__laag ll-kern__laag--{{ l.horizont | default: 'onbekend' }}" style="top: {{ l.van_cm | times: 100.0 | divided_by: diep }}%; height: {{ l.tot_cm | minus: l.van_cm | times: 100.0 | divided_by: diep }}%;" title="{{ l.van_cm }} tot {{ l.tot_cm }} cm: {{ l.horizont | escape }} {{ l.grondsoort | escape }}"></div>
        {% endfor %}
        {% if p.lagen.size == 0 %}{% if p.bodemklasse %}<div class="ll-kern__type ll-kern__type--{{ p.bodemklasse | slugify }}" title="{{ p.bodemtype | escape }}"></div>{% else %}<span class="ll-kern__leeg">nog geen lagen</span>{% endif %}{% endif %}
        {% if p.water_cm_onder_maaiveld %}<div class="ll-kern__water" style="top: {{ p.water_cm_onder_maaiveld | times: 100.0 | divided_by: diep }}%;"><span>water {{ p.water_cm_onder_maaiveld }} cm</span></div>{% endif %}
        <span class="ll-kern__schaal ll-kern__schaal--0">0</span><span class="ll-kern__schaal ll-kern__schaal--onder">{{ diep }} cm</span>
      </div>
      <dl class="ll-punt__gegevens">
        {% if p.lagen.size > 0 %}
        <dt>Lagen</dt>
        <dd><ul>{% for l in p.lagen %}<li>{{ l.van_cm }} tot {{ l.tot_cm }} cm: {{ l.horizont | escape }}{% if l.grondsoort %}, {{ l.grondsoort | escape }}{% endif %}{% if l.kleur %}, {{ l.kleur | escape }}{% endif %}{% if l.notitie %} ({{ l.notitie | escape }}){% endif %}</li>{% endfor %}</ul></dd>
        {% endif %}
        <dt>Bodemtype</dt><dd>{% if p.bodemtype %}{{ p.bodemtype | escape }}{% else %}<span class="ll-leeg">nog aan te vullen</span>{% endif %}</dd>
        <dt>Bodemkaart</dt><dd>{% if p.bodemkaart %}{{ p.bodemkaart | escape }}{% else %}<span class="ll-leeg">nog aan te vullen</span>{% endif %}</dd>
        {% if p.landschap %}<dt>Landschap</dt><dd>{{ p.landschap | escape }}</dd>{% endif %}
        {% if p.natuurtype %}<dt>Natuurtype</dt><dd>{{ p.natuurtype | escape }}</dd>{% endif %}
        {% if p.grondwatertrap %}<dt>Grondwatertrap</dt><dd>{{ p.grondwatertrap | escape }}</dd>{% endif %}
        {% if p.water_cm_onder_maaiveld %}<dt>Water</dt><dd>{{ p.water_cm_onder_maaiveld }} cm onder maaiveld ({{ p.water_m_NAP | round: 2 | replace: '.', ',' }} m NAP)</dd>{% elsif p.notitie contains 'nat' %}<dt>Water</dt><dd>{{ p.notitie | escape }}</dd>{% endif %}
        {% if p.boordiepte_cm %}<dt>Geboorde diepte</dt><dd>tot {{ p.boordiepte_cm }} cm</dd>{% endif %}
        {% if p.humus_cm %}<dt>Humus</dt><dd>{{ p.humus_cm }} cm</dd>{% endif %}
        {% if p.roest_cm %}<dt>Roest</dt><dd>vanaf {{ p.roest_cm }} cm</dd>{% endif %}
        {% if p.begroeiing %}<dt>Begroeiing</dt><dd>{{ p.begroeiing | escape }}</dd>{% endif %}
        {% if p.dieren %}<dt>Dieren</dt><dd>{{ p.dieren | escape }}</dd>{% endif %}
        {% if p.notitie and p.water_cm_onder_maaiveld == nil %}{% unless p.notitie contains 'nat' %}{% unless p.notitie contains 'podzolwandje' %}<dt>Notitie</dt><dd>{{ p.notitie | escape }}</dd>{% endunless %}{% endunless %}{% endif %}
      </dl>
    </div>
    {% if p.foto.size > 0 %}
    <div class="ll-punt__fotos">
      {% for f in p.foto %}<img src="{{ '/assets/img/landschapslijn/' | append: f | relative_url | escape }}" alt="Punt {{ p.punt | escape }}, foto {{ forloop.index }}" loading="lazy">{% endfor %}
    </div>
    {% endif %}
  </article>
{% endfor %}
</div>

## Van hoog en droog naar laag en nat

De grote lijn is eenvoudig: in het westen ligt het hoog en droog, bij het ven ligt het laag en nat. En overal is het zand; nergens vonden we **leem**. In de drogere boringen kwamen we tot het **moedermateriaal** (de C-horizont). Bij de natte punten 4, 6 en 7 kwamen we niet zo diep: daar stond het water in de weg.

Op de hoge punten vonden we **podzol** (punt 1 en 2) en **duinvaaggrond**, stuifzand (punt 3 en 5), bodems die door heide en stuifzand zijn gemaakt. In de laagte bij punt 4 en 7 vonden we **humus op donker zand**, met water op 60 cm. Punt 6 is soms nat. Hoogte alleen verklaart het niet: punt 6 ligt even hoog als punt 1 en 2, ongeveer 15,7 m NAP.

**De natte plek.** De laagte bij het ven is een kuil waar het water niet wegzakt, maar dicht onder de grond blijft staan. De wind blies hier in de ijstijd zand weg en liet die kuil achter: een uitblazingskom. De geomorfologische kaart bevestigt het: bij punt 4 en 5 staat de code N51, uitblazingskom. De andere punten liggen op landduinen (L54). Het natuurpadboekje van 1985 zegt dat het ven alleen regenwater krijgt en dat de bodem geen water doorlaat; dat hebben wij zelf niet vastgesteld.

**Drie bodemtypes:**

<ul class="ll-bodemlegenda">
  <li><span class="ll-swatch" style="background:#8a6a44"></span><strong>Podzol</strong>: punt 1, 2 en het wandje P</li>
  <li><span class="ll-swatch" style="background:#cdb074"></span><strong>Duinvaaggrond</strong>, stuifzand: punt 3 en 5</li>
  <li><span class="ll-swatch" style="background:#39291b"></span><strong>Humus op donker zand</strong>, natte plek: punt 4, 6 en 7</li>
</ul>

**Podzol.** Vier lagen van boven naar onder: strooisel (mos en heide), een lichtgrijze uitspoelingslaag (loodzand), een donkerbruine tot zwarte inspoelingslaag en daaronder geel dekzand uit de ijstijd. Zo werkt het: de regen zet thee van de heide. Het zure water neemt ijzer en humus mee naar beneden. Bovenin blijft bleek zand achter, lager zetten ijzer en humus zich weer af. Op het podzolwandje P konden we deze lagen meten (grenzen bij benadering): uitspoeling tot ongeveer 40 cm, daaronder de donkere inspoelingslaag tot ongeveer 60 cm, die direct op het gele dekzand ligt.

**Duinvaaggrond.** Stuifzand dat steeds opnieuw verstoof. Er zijn bijna geen lagen: een dun humuslaagje op zand. Telkens als het zand weer ging stuiven, begon de bodem opnieuw.

**Humus op donker zand.** Dit vonden we in de natte plek. We geven het geen vaste naam, want we vonden geen veen en geen leem. Het is donker, humusrijk zand met water op 60 cm.

Bekijk de lijn [in 3D]({{ '/adoptiegebied/landschapslijn/3d/' | relative_url }}): de boorkolommen tonen per boring de lagen die we van de boorfoto's aflazen. De grenzen zijn bij benadering, want de boorkernen raken door het boren wat door elkaar. Bij het podzolwandje P zijn de lagen het scherpst.

**Kaart en veld naast elkaar.** De bodemkaart en de geomorfologische kaart geven per punt dit beeld. De bodemkaart kent aan het ven zelf geen bodemtype toe, daar staat water. Let op punt P: de kaart verwacht duinvaaggrond, maar in het wandje zagen we een duidelijke podzol.

| Punt | Veld (wat we zagen) | Bodemkaart | Geomorfologie |
| --- | --- | --- | --- |
| 1 | Podzol | Hn21 veldpodzol | Landduinen (L54) |
| 2 | Podzol | Hn21 veldpodzol | Landduinen (L54) |
| 3 | Duinvaaggrond | Zd21 duinvaaggrond | Landduinen (L54) |
| P | Veldpodzol (wandje) | Zd21 duinvaaggrond | Landduinen (L54) |
| 4 | Humus op donker zand, nat | Water, bodem en oever ven | Uitblazingskom (N51) |
| 5 | Duinvaaggrond | Zd21 duinvaaggrond | Uitblazingskom (N51) |
| 6 | Humus op donker zand, nat | Zd21 duinvaaggrond | Landduinen (L54) |
| 7 | Humus op donker zand, nat | Zd21 duinvaaggrond | Landduinen (L54) |

Bron: eigen kaartonderzoek van de groep (BRO Bodemkaart, geomorfologische kaart en grondwatertrappen).

## Grondwater: op rood, en toch water op 60 cm

Bij het eerste strandje staat een **grondwatermeter**. Volgens het bord zit het grondwater daar gemiddeld 3 tot 4 meter onder de grond. Op 25 november stond de stand **helemaal onderin het rode vak**: lager dan gemiddeld.

Toch vonden we bij **boring 4 en 7 water op 60 cm**. Tot waar we boorden was het alleen zand, geen leem. Hoe kan dat? Eén mogelijke uitleg is een **schijnwaterspiegel**: regenwater dat blijft staan op een laag die het slecht doorlaat, hoog boven het echte grondwater. Volgens het bord ligt onder het ven een **verdichte leemlaag** die als een kommetje werkt. Die laag hebben wij zelf **niet aangetoond**, dus dit is nog niet bewezen.

> *Zand is een zeef, leem is een kommetje.* Het ven is een regenbakje bovenop een grote zandzeef. Dat zegt het bord; zelf hebben we het niet aangeboord.

Het natuurpadboekje van 1985 zegt het nog sterker: het ven krijgt alleen regenwater en de bodem laat geen water door. Dat past beter bij een laag onder het ven dan bij gewoon grondwater.

Wat het precies is, weten we nog niet. We schatten het ongeveer half om half: of het is grondwater dat hier hoger staat, of het is een laag die het regenwater vasthoudt. Eén proef beslist het: boor dieper dan de natte laag. Wordt het eronder weer droog, dan houdt een laag het water vast. Blijft het nat, dan weten we het nog niet. Daarnaast willen we de waterstand van het ven in meters NAP meten en vergelijken met het water in de boorgaten.

## Hoe oud is het Oud Meer?

Er lopen drie leeftijden door elkaar: het **zand**, de **natte plek** (de kom) en het **water** (het ven zelf). We zetten per bewering de zekerheid en de bron erbij.

| Bewering | Zekerheid | Bron |
| --- | --- | --- |
| Het zand komt uit de ijstijd (Weichselien, dekzand), ouder dan 10.000 jaar | hoog | algemeen, dekzandrug Midden-Brabant |
| De kom is door de wind uitgeblazen (uitblazingskom) | hoog | geomorfologische kaart, code N51 bij punt 4 en 5; boekje 1985 blz. 30 noemt uitstuiving |
| Het ven bestond al voor 1920 | ongeveer 80% | boekje 1985 blz. 6: bij de bebossing van 1920 tot 1940 bleef alleen de omgeving van het ven open |
| Het ven is ontstaan door turf, tussen 1930 en 1955 | ongeveer 25% | Ontwikkelingsvisie 2022 zegt dit voorzichtig; beheerplan noemt vervening, diepte ongeveer 1,5 m; boekje 1985 noemt geen turf |
| De huidige vorm is er sinds ongeveer 1955, dus ongeveer 70 jaar | redelijk | Ontwikkelingsvisie 2022 (kaarten 1850, 1900, 1930 en 1955) |
| Op de kaart van 1850 heet het nog geen Oud Meer; het hoort bij de Breugelsche heide, met meer vennen | redelijk | Ontwikkelingsvisie 2022; het beheerplan ziet op de kaart van 1900 het Oud Meer en de natte laagtes |

De wind heeft de kom dus vrijwel zeker gemaakt. Dat het ven door turf is ontstaan, is maar één voorzichtige uitleg uit één rapport. Turf is hier misschien later gestoken, maar bewezen is dat niet.

De kaarten gaan we zelf nakijken op [Topotijdreis](https://www.topotijdreis.nl/). Het past bij [de les over het cultuurhistorische landschap]({% post_url 2026-11-25-les-cultuurhistorisch-landschap %}): tussen 1920 en 1950 werd het gebied grotendeels ontwaterd en beplant met grove den en eik, en tot 1955 werd bijna alle heide ontgonnen of bebost.

## Tijdlijn

Alleen feiten uit onze bronnen, van oud naar jong.

<ol class="ll-tijdlijn">
  <li><span class="ll-tijdlijn__jaar">Tot ongeveer 12.000 jaar geleden</span>IJstijd. De wind verstuift zand tot dekzandruggen en uitblaaskommen.</li>
  <li><span class="ll-tijdlijn__jaar">Daarna, warmer en natter</span>Er ontstaan vennen, en op diepe plekken veen. Dit is algemene landschapsgeschiedenis; in onze eigen boringen vonden we geen veen.</li>
  <li><span class="ll-tijdlijn__jaar">Middeleeuwen</span>Het bos wordt gekapt, heide ontstaat.</li>
  <li><span class="ll-tijdlijn__jaar">1311</span>De grenzen van Son en Breugel worden vastgelegd.</li>
  <li><span class="ll-tijdlijn__jaar">1355</span>Son krijgt de woeste gronden in gebruik tegen een jaarlijkse cijns aan de hertog van Brabant: twintig stuivers, later dertig. Dit is een betaling, geen verdeling van gebieden.</li>
  <li><span class="ll-tijdlijn__jaar">16e en 17e eeuw</span>De potstal: gemaaide heide en zand gaan de stal in, de mest gaat naar de akker. Plaggen gaan vooral in aarden wallen en op daknokken. In de 16e eeuw zijn er ook stuifzand en hoge zandbergen bij Son; soldaten kampeerden erachter in de Tachtigjarige Oorlog.</li>
  <li><span class="ll-tijdlijn__jaar">18e en 19e eeuw</span>Een tweede golf stuifzand; rond 1900 waait het zand het dorp in. Eeuwenlang wordt er turf in vennen gestoken (een of twee dagen per jaar, een schop per gezin). Of dat ook in het Oud Meer gebeurde, is niet bewezen.</li>
  <li><span class="ll-tijdlijn__jaar">1920 tot 1940</span>De omgeving van het Oud Meer wordt bebost met grove den (stuthout voor de mijnen, werkverschaffing, en om het stuiven te stoppen). Alleen de directe omgeving van het ven blijft open.</li>
  <li><span class="ll-tijdlijn__jaar">1955</span>Het ven heeft zijn huidige vorm (Ontwikkelingsvisie 2022).</li>
  <li><span class="ll-tijdlijn__jaar">1959</span>Een ansichtkaart "Son, Oud Meer", met als bijschrift dat het Oud Meer bij de gemeenschappelijke gronden van Son hoort.</li>
  <li><span class="ll-tijdlijn__jaar">1983 tot 1985</span>De wandelroute natuurpad en het boekje van IVN Son en Breugel.</li>
</ol>

## Planten en dieren

Per boorpunt staat hierboven bij **Per punt** wat we zelf zagen: eigen waarnemingen van de groep in november en december 2026. Een paar soorten staan met "mogelijk", want die hebben we nog niet zeker op naam gebracht. Bron: ons eigen document "Landschap, flora en fauna rond boorplekken". De foto's per punt komen er nog bij.

Het natuurpadboekje van 1985 noemt voor het gebied onder meer pijpenstrootje, struikheide, dopheide, grove den, zandblauwtje, buntgras, zandzegge en korstmossen, en op het water tafeleend, brilduiker, kuifeend en dodaars. Dat zijn waarnemingen uit 1985 (bron: IVN Son en Breugel, Natuurpad Oud Meer, 1985).

### Wat anderen hier zagen (GBIF)

{% assign gb = site.data.gbif_oudmeer %}
Dit zijn waarnemingen die **anderen** hebben gedeeld via [GBIF](https://www.gbif.org/), binnen ongeveer {{ gb.straal_m }} m van de lijn, in de periode {{ gb.periode }}. In totaal gaat het om {{ gb.totaal }} meldingen. Wij hebben deze niet zelf gecontroleerd; het getal achter een soort is het aantal meldingen. Het beeld is sterk vogelgericht, want vogelaars delen veel.

<div class="ll-gbif">
{% assign groepen = gb.soorten | group_by: 'groep' %}
{% for g in groepen %}
  <div class="ll-gbif__groep">
    <h4>{{ g.name | escape }}</h4>
    <ul>
    {% for s in g.items %}<li><span class="ll-gbif__nl">{{ s.nl | escape }}</span> <span class="ll-gbif__wet">{{ s.wet | escape }}</span> <span class="ll-gbif__aantal">{{ s.aantal }}</span></li>
    {% endfor %}
    </ul>
  </div>
{% endfor %}
</div>

<p class="ll-leeg">Bron: GBIF.org, opgehaald op {{ gb.opgehaald }}. <a href="https://www.gbif.org/occurrence/search?geometry=POLYGON((5.4435%2051.5084%2C5.4665%2051.5084%2C5.4665%2051.5228%2C5.4435%2051.5228%2C5.4435%2051.5084))&occurrence_status=present">Bekijk de actuele waarnemingen op GBIF</a>.</p>

## Bronnen

- [Ontwikkelingsvisie Nieuwe Heide en Oud Meer, 4 februari 2022](https://repository.officiele-overheidspublicaties.nl/externebijlagen/exb-2023-45072/currentItem)
- [Integraal beheerplan bos- en natuurterreinen Son en Breugel 2020 tot 2029](https://cuatro.sim-cdn.nl/sonenbreugel/uploads/bosbeheerplan-gemeente-son-en-breugel.pdf)
- Natuurpad Oud Meer, IVN Son en Breugel, mei 1985 (blz. 4 tot 7, 17, 21, 25 tot 26, 30 en 36)
- Geschiedenisboek Son en Breugel, hoofdstuk 4 "Son en Breugel van 1500 tot 1648"; Erfgoedvereniging Son en Breugel (twintigste eeuw)
- Eigen kaartonderzoek van de groep: [BRO Bodemkaart](https://bodemdata.nl), geomorfologische kaart en grondwatertrappen
- Boorfoto's en podzolwandje: foto's Anouk, 25 november 2026
- Hoogte: [AHN](https://www.ahn.nl), maaiveld (DTM 0,5 m) via [PDOK](https://service.pdok.nl/rws/ahn/wcs/v1_0)
- Informatiebord en grondwatermeter bij het Oud Meer (gemeente Son en Breugel, Waterschap De Dommel, provincie Noord-Brabant)
- Schijnwaterspiegel: [Joost de Vree](https://www.joostdevree.nl/s/schijnwaterstand)
- Over stuifzand en plaggen: Van Mourik en Vera (geografie.nl)
- Verder lezen: [Genen en Heide (1995)](https://natuurtijdschriften.nl/pub/405705/GenH1995049003007.pdf) en [edepot.wur.nl/202397](https://edepot.wur.nl/202397)
- Lesstof: [bodem en landschapslijn]({{ '/leermateriaal/bodem-les-10/' | relative_url }}) en [de oefenexcursie bij Heukelom]({% post_url 2026-11-21-excursie-landschapslijn-heukelom %})

<script type="application/json" id="ll-data">{{ ll | jsonify | replace: '<', '\u003c' }}</script>
<script type="module" src="{{ '/assets/js/landschapslijn.js' | relative_url }}"></script>
