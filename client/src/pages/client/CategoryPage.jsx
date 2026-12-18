import React from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Clock, ArrowRight } from 'lucide-react';
import { T, useLang } from '../../context/LanguageContext';
import { CATEGORIES, SUBCATEGORIES, getLabel } from '../../data/mockData';
import PageMeta from '../../components/ui/PageMeta';
import Duo from '../../components/ui/Duo';
import './CategoryPage.css';

const CategoryPage = () => {
  const { category } = useParams();
  const { lang } = useLang();

  const cat = CATEGORIES.find(c => c.slug === category);
  const subs = SUBCATEGORIES[category] || [];

  if (!cat) {
    return (
      <div className="cp-not-found container empty">
        <h2><T pt="Categoria não encontrada." en="Category not found." sv="Kategori ej hittad." /></h2>
        <Link to="/client/services" className="btn-primary">
          <T pt="← Voltar aos serviços" en="← Back to services" sv="← Tillbaka till tjänster" />
        </Link>
      </div>
    );
  }

  return (
    <div className="category-page">
      <PageMeta title={cat ? getLabel(cat.name, lang) : 'Category'} />

      <section className="page-head cp-hero">
        <div className="container">
          <Link to="/client/services" className="link link--back cp-back-btn">
            <ArrowLeft size={18} aria-hidden="true" />
            <T pt="Voltar" en="Back" sv="Tillbaka" />
          </Link>
          <div className="page-head__in cp-hero-inner">
            <div className="page-head__text cp-hero-content">
              <div className="bar bar--top" aria-hidden="true" />
              <h1>{getLabel(cat.name, lang)}</h1>
              <p>{getLabel(cat.desc, lang)}</p>
              <ul className="cp-hero-meta">
                <li><strong>{subs.length}</strong> <T pt="serviços" en="services" sv="tjänster" /></li>
                <li><strong>{cat.proCount}</strong> <T pt="profissionais" en="professionals" sv="proffs" /></li>
                <li><T pt="A partir de" en="From" sv="Från" /> <strong>€{cat.startingFrom.toFixed(2)}</strong></li>
              </ul>
            </div>
            <Duo src={cat.image} className="cp-hero-photo" eager />
          </div>
        </div>
      </section>

      {/* ── Subcategory list ── */}
      <section className="cp-subs-section">
        <div className="container">
          <h2 className="cp-subs-title">
            <T pt="Escolhe o tipo de serviço" en="Choose the type of service" sv="Välj typ av tjänst" />
          </h2>
          <div className="cp-subs-grid">
            {subs.map(sub => (
              <Link
                key={sub.slug}
                to={`/client/services/${category}/${sub.slug}`}
                className="cp-sub-card"
              >
                <div className="cp-sub-top">
                  <h3 className="cp-sub-name">{getLabel(sub.name, lang)}</h3>
                  <p className="cp-sub-price-wrap">
                    <span className="cp-sub-from"><T pt="A partir de" en="From" sv="Från" /></span>
                    <span className="cp-sub-price">€{sub.price.toFixed(2)}</span>
                  </p>
                </div>
                <p className="cp-sub-desc">{getLabel(sub.shortDesc, lang)}</p>
                <div className="cp-sub-footer">
                  <span className="cp-sub-duration">
                    <Clock size={15} aria-hidden="true" />
                    <span>{getLabel(sub.duration, lang)}</span>
                  </span>
                  <span className="cp-sub-cta">
                    <T pt="Ver detalhes" en="View details" sv="Visa detaljer" />
                    <ArrowRight size={16} aria-hidden="true" />
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* ── Bottom Trust ── */}
      <section className="facts cp-trust">
        <div className="container facts__in cp-trust-inner">
          <div className="facts__item cp-trust-item">
            <strong><T pt="Preço fixo garantido" en="Fixed price guaranteed" sv="Fast pris garanterat" /></strong>
            <span><T pt="Sabes o preço antes de confirmar" en="You know the price before confirming" sv="Du vet priset innan bekräftelse" /></span>
          </div>
          <div className="facts__item cp-trust-item">
            <strong><T pt="Profissionais certificados" en="Certified professionals" sv="Certifierade proffs" /></strong>
            <span><T pt="Verificados por identidade e competências" en="Verified by identity and skills" sv="Verifierade med identitet och kompetens" /></span>
          </div>
          <div className="facts__item cp-trust-item">
            <strong><T pt="Garantia de satisfação" en="Satisfaction guarantee" sv="Nöjdhetsgaranti" /></strong>
            <span><T pt="Se não ficares satisfeito, voltamos" en="If not satisfied, we come back" sv="Om inte nöjd, kommer vi tillbaka" /></span>
          </div>
        </div>
      </section>
    </div>
  );
};

export default CategoryPage;
