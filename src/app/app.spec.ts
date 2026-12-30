import {TestBed} from '@angular/core/testing';
import {vi} from 'vitest';
import {App} from './app';

describe('App', () => {
  const createApp = () => {
    const app = TestBed.createComponent(App).componentInstance;
    vi.spyOn(app, 'updateChart').mockImplementation(() => undefined);
    return app;
  };

  it('computes the F-value of the sample data', () => {
    const app = createApp();
    app.loadSampleData();
    expect(app.finalFValue()).toBeCloseTo(36.95, 2);
  });

  it('updates the required F-value when a parameter changes', () => {
    const app = createApp();
    expect(app.targetFValue()).toBeCloseTo(15, 10);
    app.dValueControl.setValue(0.21);
    app.n0Control.setValue(1e6);
    expect(app.targetFValue()).toBeCloseTo(2.52, 10);
  });

  it('scales a recipe to the target weight', () => {
    const app = createApp();
    app.targetWeightControl.setValue(1000);
    app.scaleRecipe();
    expect(app.recipeTotals().totalWeight).toBeCloseTo(1000, 2);
  });

  it('clears the previous result when a file is rejected', () => {
    const app = createApp();
    app.loadSampleData();
    app.parseCSV('a,b\n1,2');
    expect(app.finalFValue()).toBeNull();
    expect(app.errorMessage()).toBeTruthy();
  });
});
